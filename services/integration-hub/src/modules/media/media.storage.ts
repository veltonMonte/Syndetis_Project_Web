import { Injectable } from '@nestjs/common';
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { Readable } from 'node:stream';
import { MediaConfig } from './media.config.js';

export class InvalidImage extends Error {}
export abstract class MediaStorage {
  abstract sign(key: string, type: string, bytes: number): Promise<string>;
  abstract read(key: string, maxBytes: number): Promise<Buffer>;
  abstract write(key: string, data: Buffer): Promise<void>;
  abstract remove(key: string): Promise<void>;
}

@Injectable()
export class S3MediaStorage extends MediaStorage {
  private readonly client: S3Client;
  constructor(private readonly config: MediaConfig) {
    super();
    this.client = new S3Client({
      region: config.region, endpoint: config.endpoint, forcePathStyle: Boolean(config.endpoint),
      credentials: config.accessKey && config.secretKey ? { accessKeyId: config.accessKey, secretAccessKey: config.secretKey } : undefined,
      maxAttempts: 2,
      requestChecksumCalculation: 'WHEN_REQUIRED',
    });
  }
  sign(key: string, type: string, bytes: number): Promise<string> {
    return getSignedUrl(this.client, new PutObjectCommand({ Bucket: this.config.bucket, Key: key, ContentType: type, ContentLength: bytes }),
      { expiresIn: this.config.urlSeconds, signableHeaders: new Set(['content-type', 'content-length']) });
  }
  async read(key: string, maxBytes: number): Promise<Buffer> {
    const object = await this.client.send(new GetObjectCommand({ Bucket: this.config.bucket, Key: key }), { abortSignal: AbortSignal.timeout(30_000) });
    if (!object.Body) throw new InvalidImage('Arquivo vazio');
    const body = object.Body as Readable;
    if ((object.ContentLength ?? 0) > maxBytes) {
      body.destroy();
      throw new InvalidImage('Arquivo acima do tamanho declarado');
    }
    const chunks: Buffer[] = [];
    let size = 0;
    try {
      for await (const chunk of body as AsyncIterable<Uint8Array>) {
        size += chunk.length;
        if (size > maxBytes) throw new InvalidImage('Arquivo acima do tamanho declarado');
        chunks.push(Buffer.from(chunk));
      }
    } finally { body.destroy(); }
    return Buffer.concat(chunks);
  }
  async write(key: string, data: Buffer): Promise<void> {
    await this.client.send(new PutObjectCommand({ Bucket: this.config.bucket, Key: key, Body: data, ContentType: 'image/webp', CacheControl: 'public,max-age=31536000,immutable' }), { abortSignal: AbortSignal.timeout(30_000) });
  }
  async remove(key: string): Promise<void> {
    await this.client.send(new DeleteObjectCommand({ Bucket: this.config.bucket, Key: key }), { abortSignal: AbortSignal.timeout(10_000) });
  }
  onApplicationShutdown(): void { this.client.destroy(); }
}
