import { ConfigService } from '@nestjs/config';
import { MediaConfig } from '../src/modules/media/media.config.js';
import { MediaRepository, type MediaRecord } from '../src/modules/media/media.repository.js';
import { InvalidImage, MediaStorage } from '../src/modules/media/media.storage.js';

export const STORE = '859f626c-8711-4834-ae3f-4d0a99103ca5';
export function mediaConfig(extra: Record<string, unknown> = {}) {
  return new MediaConfig(new ConfigService({ MEDIA_ENABLED: 'true', S3_BUCKET: 'media-test', S3_REGION: 'us-east-1',
    S3_ENDPOINT: 'http://localhost:9000', S3_PUBLIC_BASE_URL: 'https://cdn.example.test',
    S3_ACCESS_KEY_ID: 'test-access-key', S3_SECRET_ACCESS_KEY: 'test-secret-key', ...extra }));
}
export class MemoryMediaRepository extends MediaRepository {
  records = new Map<string, MediaRecord>();
  locks = new Map<string, string>();
  async reserve(r: MediaRecord, quota: number, now: number) {
    const count = [...this.records.values()].filter(v => v.storeId === r.storeId &&
      (v.status === 'READY' || v.status === 'PENDING' && v.expiresAt > now)).length;
    if (count >= quota) return false;
    this.records.set(r.id, structuredClone(r)); return true;
  }
  async get(store: string, id: string) {
    const r = this.records.get(id); return r?.storeId === store ? structuredClone(r) : undefined;
  }
  async claim(_store: string, id: string, token: string) {
    if (this.locks.has(id)) return false;
    this.locks.set(id, token); return true;
  }
  async finish(r: MediaRecord, token: string) {
    if (this.locks.get(r.id) !== token || this.records.get(r.id)?.status !== 'PENDING' ||
      r.status === 'READY' && r.expiresAt <= Date.now()) return false;
    this.records.set(r.id, structuredClone(r)); this.locks.delete(r.id); return true;
  }
  async unlock(_store: string, id: string, token: string) { if (this.locks.get(id) === token) this.locks.delete(id); }
}
export class FakeMediaStorage extends MediaStorage {
  objects = new Map<string, Buffer>();
  signed: { key: string; type: string; bytes: number }[] = [];
  async sign(key: string, type: string, bytes: number) {
    this.signed.push({ key, type, bytes }); return `http://s3.test/${key}`;
  }
  async read(key: string, maxBytes: number) {
    const data = this.objects.get(key);
    if (!data) throw new Error('NoSuchKey');
    if (data.length > maxBytes) throw new InvalidImage('Arquivo acima do tamanho declarado');
    return data;
  }
  async write(key: string, data: Buffer) { this.objects.set(key, data); }
  async remove(key: string) { this.objects.delete(key); }
}
