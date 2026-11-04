import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class MediaConfig {
  readonly enabled: boolean;
  readonly maxBytes: number;
  readonly maxDimension: number;
  readonly maxPixels: number;
  readonly storeQuota: number;
  readonly urlSeconds: number;
  readonly bucket: string;
  readonly endpoint?: string;
  readonly publicBase: string;
  readonly region: string;
  readonly accessKey?: string;
  readonly secretKey?: string;
  readonly coreUrl: string;

  constructor(config: ConfigService) {
    const value = (name: string, fallback = ''): string => String(config.get(name) ?? fallback);
    const integer = (name: string, fallback: number, max: number): number => {
      const n = Number(value(name, String(fallback)));
      if (!Number.isSafeInteger(n) || n < 1 || n > max) throw new Error(`${name} inválido`);
      return n;
    };
    const enabled = value('MEDIA_ENABLED', 'false');
    if (!['true', 'false'].includes(enabled)) throw new Error('MEDIA_ENABLED inválido');
    this.enabled = enabled === 'true';
    this.maxBytes = integer('MEDIA_MAX_BYTES', 8_388_608, 33_554_432);
    this.maxDimension = integer('MEDIA_MAX_DIMENSION', 6000, 12000);
    this.maxPixels = integer('MEDIA_MAX_PIXELS', 16_000_000, 40_000_000);
    this.storeQuota = integer('MEDIA_STORE_QUOTA', 200, 10000);
    this.urlSeconds = integer('MEDIA_URL_TTL_SECONDS', 120, 300);
    this.bucket = value('S3_BUCKET');
    this.endpoint = value('S3_ENDPOINT') || undefined;
    this.publicBase = value('S3_PUBLIC_BASE_URL').replace(/\/$/, '');
    this.region = value('S3_REGION', 'us-east-1');
    this.accessKey = value('S3_ACCESS_KEY_ID') || undefined;
    this.secretKey = value('S3_SECRET_ACCESS_KEY') || undefined;
    this.coreUrl = value('CORE_SERVICE_URL', 'http://localhost:8082').replace(/\/$/, '');
    if (!this.enabled) return;
    if (!/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(this.bucket)) throw new Error('S3_BUCKET inválido');
    for (const address of [this.publicBase, ...(this.endpoint ? [this.endpoint] : [])]) {
      const url = new URL(address);
      if (url.username || url.password || url.search || url.hash ||
          (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost', '127.0.0.1', 'minio'].includes(url.hostname)))) {
        throw new Error('S3 exige HTTPS, exceto no armazenamento local');
      }
    }
    if (Boolean(this.accessKey) !== Boolean(this.secretKey)) throw new Error('Informe ambas as credenciais S3');
  }
}
