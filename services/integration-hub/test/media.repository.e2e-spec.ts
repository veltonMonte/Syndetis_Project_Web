import { randomUUID } from 'node:crypto';
import { Redis } from 'ioredis';
import { RedisMediaRepository, type MediaRecord } from '../src/modules/media/media.repository.js';

// Opt-in real Redis, isolated from business services; S3 always remains fake.
const integration = process.env.SOL_TEST_REDIS_URL ? describe : describe.skip;
integration('Media Redis Lua atomicity', () => {
  let redis: Redis; let repo: RedisMediaRepository;
  const stores: string[] = [];
  const store = () => { const id = randomUUID(); stores.push(id); return id; };
  function record(storeId: string): MediaRecord {
    const id = randomUUID(); return { id, storeId, key: `stores/${storeId}/${id}`, type: 'image/png', bytes: 50, status: 'PENDING', expiresAt: Date.now() + 120000 };
  }
  beforeAll(async () => {
    redis = new Redis(process.env.SOL_TEST_REDIS_URL!, { maxRetriesPerRequest: 1, retryStrategy: () => null });
    await redis.ping(); repo = new RedisMediaRepository(redis);
  });
  afterAll(async () => {
    if (!redis) return;
    for (const id of stores) { const keys = await redis.keys(`media:{${id}}:*`); if (keys.length) await redis.del(...keys); }
    await redis.quit();
  });
  afterEach(() => vi.restoreAllMocks());
  it('allows only one competing reservation and separates stores', async () => {
    const id = store(); const a = record(id); const b = record(id);
    const result = await Promise.all([repo.reserve(a, 1, Date.now()), repo.reserve(b, 1, Date.now())]);
    expect(result.filter(Boolean)).toHaveLength(1);
    expect(await repo.reserve(record(store()), 1, Date.now())).toBe(true);
  });
  it('uses fenced locks, persists READY quota and releases rejected reservations', async () => {
    const id = store(); const a = record(id); expect(await repo.reserve(a, 1, Date.now())).toBe(true);
    expect(await repo.claim(id, a.id, 'worker-one')).toBe(true); expect(await repo.claim(id, a.id, 'worker-two')).toBe(false);
    expect(await repo.finish({ ...a, status: 'READY' }, 'worker-two')).toBe(false);
    await repo.unlock(id, a.id, 'worker-two'); expect(await repo.claim(id, a.id, 'other')).toBe(false);
    expect(await repo.finish({ ...a, status: 'READY', url: 'https://cdn.example.test/processed/file.webp' }, 'worker-one')).toBe(true);
    expect(await redis.ttl(`media:{${id}}:record:${a.id}`)).toBe(-1);
    expect(await repo.reserve(record(id), 1, Date.now())).toBe(false);
    const rejectedStore = store(); const rejected = record(rejectedStore);
    await repo.reserve(rejected, 1, Date.now()); await repo.claim(rejectedStore, rejected.id, 'rejector');
    expect(await repo.finish({ ...rejected, status: 'REJECTED' }, 'rejector')).toBe(true);
    expect(await repo.reserve(record(rejectedStore), 1, Date.now())).toBe(true);
  });
  it('does not resurrect expired quota when processing finishes late', async () => {
    const id = store(); const a = record(id); const start = Date.now();
    await repo.reserve(a, 1, start); await repo.claim(id, a.id, 'slow-worker');
    vi.spyOn(Date, 'now').mockReturnValue(start + 121000);
    const b = record(id); expect(await repo.reserve(b, 1, Date.now())).toBe(true);
    expect(await repo.finish({ ...a, status: 'READY' }, 'slow-worker')).toBe(false);
    expect(await repo.get(id, a.id)).toMatchObject({ status: 'PENDING' });
    expect(await redis.zcard(`media:{${id}}:quota`)).toBe(1);
  });
});
