import { Inject, Injectable } from '@nestjs/common';
import { Redis } from 'ioredis';
import { REDIS_CLIENT } from '../../config/redis.module.js';

export type MediaStatus = 'PENDING' | 'READY' | 'REJECTED';
export interface MediaRecord {
  id: string; storeId: string; key: string; type: string; bytes: number;
  status: MediaStatus; expiresAt: number; url?: string; thumbnailUrl?: string; reason?: string;
}
export abstract class MediaRepository {
  abstract reserve(record: MediaRecord, quota: number, now: number): Promise<boolean>;
  abstract get(store: string, id: string): Promise<MediaRecord | undefined>;
  abstract claim(store: string, id: string, token: string): Promise<boolean>;
  abstract finish(record: MediaRecord, token: string): Promise<boolean>;
  abstract unlock(store: string, id: string, token: string): Promise<void>;
}

@Injectable()
export class RedisMediaRepository extends MediaRepository {
  constructor(@Inject(REDIS_CLIENT) private readonly redis: Redis) { super(); }
  private keys(store: string, id: string): [string, string, string] {
    return [`media:{${store}}:quota`, `media:{${store}}:record:${id}`, `media:{${store}}:lock:${id}`];
  }
  async reserve(record: MediaRecord, quota: number, now: number): Promise<boolean> {
    const [ledger, key] = this.keys(record.storeId, record.id);
    return Number(await this.redis.eval(`
      redis.call('ZREMRANGEBYSCORE', KEYS[1], '-inf', ARGV[1])
      if redis.call('ZCARD', KEYS[1]) >= tonumber(ARGV[2]) then return 0 end
      if redis.call('EXISTS', KEYS[2]) == 1 then return 0 end
      redis.call('SET', KEYS[2], ARGV[4], 'EX', 86400)
      redis.call('ZADD', KEYS[1], ARGV[3], ARGV[5])
      return 1`, 2, ledger, key, now, quota, record.expiresAt, JSON.stringify(record), record.id)) === 1;
  }
  async get(store: string, id: string): Promise<MediaRecord | undefined> {
    const raw = await this.redis.get(this.keys(store, id)[1]);
    return raw ? JSON.parse(raw) as MediaRecord : undefined;
  }
  async claim(store: string, id: string, token: string): Promise<boolean> {
    return await this.redis.set(this.keys(store, id)[2], token, 'PX', 180_000, 'NX') === 'OK';
  }
  async finish(record: MediaRecord, token: string): Promise<boolean> {
    const [ledger, key, lock] = this.keys(record.storeId, record.id);
    return Number(await this.redis.eval(`
      if redis.call('GET', KEYS[3]) ~= ARGV[1] then return 0 end
      local raw = redis.call('GET', KEYS[2])
      if not raw or cjson.decode(raw).status ~= 'PENDING' then return 0 end
      if ARGV[3] == 'READY' then
        local score = redis.call('ZSCORE', KEYS[1], ARGV[4])
        if not score or tonumber(score) <= tonumber(ARGV[5]) then return 0 end
        redis.call('SET', KEYS[2], ARGV[2])
        redis.call('ZADD', KEYS[1], '+inf', ARGV[4])
      else
        redis.call('SET', KEYS[2], ARGV[2], 'EX', 86400)
        redis.call('ZREM', KEYS[1], ARGV[4])
      end
      redis.call('DEL', KEYS[3])
      return 1`, 3, ledger, key, lock, token, JSON.stringify(record), record.status, record.id, Date.now())) === 1;
  }
  async unlock(store: string, id: string, token: string): Promise<void> {
    await this.redis.eval(`if redis.call('GET', KEYS[1]) == ARGV[1] then return redis.call('DEL', KEYS[1]) end return 0`, 1, this.keys(store, id)[2], token);
  }
}
