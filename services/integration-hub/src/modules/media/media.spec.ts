import { ConfigService } from '@nestjs/config';
import { S3Client } from '@aws-sdk/client-s3';
import { Readable } from 'node:stream';
import sharp from 'sharp';
import { FakeMediaStorage, mediaConfig, MemoryMediaRepository, STORE } from '../../../test/media-fixtures.js';
import { CoreMediaStoreAccess } from './media.access.js';
import { MediaConfig } from './media.config.js';
import { MediaProcessor } from './media.processor.js';
import { MediaService } from './media.service.js';
import { S3MediaStorage } from './media.storage.js';

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('Media: decoding and bounded storage', () => {
  it.each(['jpeg', 'png', 'webp'] as const)('decodes %s and writes web/thumbnail without EXIF', async format => {
    const source = await sharp({ create: { width: 640, height: 480, channels: 3, background: '#bbaaff' } })
      .withExif({ IFD0: { Artist: 'private-name', Copyright: 'private-metadata' } }).toFormat(format).toBuffer();
    expect((await sharp(source).metadata()).exif).toBeDefined();
    const result = await new MediaProcessor(mediaConfig()).process(source, `image/${format}`);
    for (const output of [result.web, result.thumbnail]) {
      const meta = await sharp(output).metadata();
      expect(meta.format).toBe('webp'); expect(meta.exif).toBeUndefined(); expect(meta.xmp).toBeUndefined(); expect(meta.icc).toBeUndefined();
    }
    expect((await sharp(result.thumbnail).metadata()).width).toBe(320);
  });
  it('rejects SVG, GIF, truncated magic bytes and mismatched declared formats', async () => {
    const processor = new MediaProcessor(mediaConfig());
    for (const data of [Buffer.from('<svg onload="alert(1)"/>'), Buffer.from('GIF89a'), Buffer.from([255, 216, 255, 0])]) {
      await expect(processor.process(data, 'image/jpeg')).rejects.toThrow();
    }
    const png = await sharp({ create: { width: 10, height: 10, channels: 3, background: '#fff' } }).png().toBuffer();
    await expect(processor.process(png, 'image/jpeg')).rejects.toThrow(/formato/);
  });
  it('rejects encoded size, dimensions and pixel bombs', async () => {
    const png = await sharp({ create: { width: 100, height: 100, channels: 3, background: '#fff' } }).png().toBuffer();
    await expect(new MediaProcessor(mediaConfig({ MEDIA_MAX_BYTES: 20 })).process(png, 'image/png')).rejects.toThrow(/Tamanho/);
    await expect(new MediaProcessor(mediaConfig({ MEDIA_MAX_DIMENSION: 80 })).process(png, 'image/png')).rejects.toThrow(/Dimens/);
    await expect(new MediaProcessor(mediaConfig({ MEDIA_MAX_PIXELS: 100 })).process(png, 'image/png')).rejects.toThrow();
  });
  it('presigns only a short lifetime and binds content type and length without contacting S3', async () => {
    const storage = new S3MediaStorage(mediaConfig());
    const url = new URL(await storage.sign(`stores/${STORE}/uuid`, 'image/png', 300));
    expect(url.searchParams.get('X-Amz-Expires')).toBe('120');
    expect(url.searchParams.get('X-Amz-SignedHeaders')).toContain('content-length');
    expect(url.searchParams.get('X-Amz-SignedHeaders')).toContain('content-type');
    expect(url.searchParams.has('x-amz-checksum-crc32')).toBe(false);
    storage.onApplicationShutdown();
  });
  it('aborts an oversized stream even if Content-Length is absent or false', async () => {
    const storage = new S3MediaStorage(mediaConfig());
    const body = Readable.from([Buffer.alloc(20), Buffer.alloc(20)]);
    vi.spyOn(S3Client.prototype, 'send').mockImplementation(async () => ({ Body: body }));
    await expect(storage.read('key', 30)).rejects.toThrow(/tamanho/); expect(body.destroyed).toBe(true);
    storage.onApplicationShutdown();
  });
  it('fails closed on ownership checks and on core outages', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 403 })); vi.stubGlobal('fetch', fetchMock);
    const access = new CoreMediaStoreAccess(mediaConfig());
    await expect(access.assertOwner(STORE, 'Bearer local')).rejects.toThrow(/autorizada/);
    fetchMock.mockRejectedValueOnce(new Error('offline'));
    await expect(access.assertOwner(STORE, 'Bearer local')).rejects.toThrow(/propriedade/);
  });
  it('validates configuration bounds and TLS', () => {
    expect(() => mediaConfig({ MEDIA_URL_TTL_SECONDS: 301 })).toThrow();
    expect(() => mediaConfig({ S3_PUBLIC_BASE_URL: 'http://unsafe.example.test' })).toThrow();
    expect(() => new MediaConfig(new ConfigService({ MEDIA_ENABLED: 'bad' }))).toThrow();
  });
});

describe('Media: reservations and retry safety', () => {
  function fixture(quota = 200) {
    const config = mediaConfig({ MEDIA_STORE_QUOTA: quota });
    const repo = new MemoryMediaRepository(); const storage = new FakeMediaStorage();
    const access = { assertOwner: vi.fn().mockResolvedValue(undefined) }; const processor = new MediaProcessor(config);
    return { repo, storage, access, processor, service: new MediaService(config, access, repo, storage, processor) };
  }
  it('serializes competing quota reservations and only generates server keys', async () => {
    const { service, storage } = fixture(1);
    const results = await Promise.allSettled([service.create(STORE, 'image/png', 50, 'Bearer local'), service.create(STORE, 'image/png', 50, 'Bearer local')]);
    expect(results.filter(r => r.status === 'fulfilled')).toHaveLength(1);
    for (const signed of storage.signed) expect(signed.key).toMatch(new RegExp(`^stores/${STORE}/[a-f0-9-]{36}$`));
    await expect(service.create('../other', 'image/png', 50, 'Bearer local')).rejects.toThrow();
  });
  it('expires pending uploads, releases quota and never produces a final URL', async () => {
    const { service } = fixture(1); const start = Date.now();
    const created = await service.create(STORE, 'image/png', 50, 'Bearer local');
    vi.spyOn(Date, 'now').mockReturnValue(start + 121000);
    expect(await service.finalize(STORE, created.id, 'Bearer local')).toMatchObject({ status: 'REJECTED', reason: 'Upload expirado' });
    await expect(service.create(STORE, 'image/png', 50, 'Bearer local')).resolves.toHaveProperty('id');
  });
  it('rejects simultaneous finalizations, retries transient failure and is idempotent once ready', async () => {
    const { service, processor, storage } = fixture();
    const source = await sharp({ create: { width: 20, height: 20, channels: 3, background: '#fff' } }).png().toBuffer();
    const upload = await service.create(STORE, 'image/png', source.length, 'Bearer local');
    const key = storage.signed[0].key; storage.objects.set(key, source);
    vi.spyOn(storage, 'read').mockRejectedValueOnce(new Error('temporary storage outage'));
    await expect(service.finalize(STORE, upload.id, 'Bearer local')).rejects.toThrow(/temporary/);
    expect(await service.status(STORE, upload.id, 'Bearer local')).toMatchObject({ status: 'PENDING' });
    const process = vi.spyOn(processor, 'process');
    const result = await Promise.allSettled([service.finalize(STORE, upload.id, 'Bearer local'), service.finalize(STORE, upload.id, 'Bearer local')]);
    expect(result.filter(r => r.status === 'fulfilled')).toHaveLength(1); expect(process).toHaveBeenCalledTimes(1);
    expect(storage.objects.has(key)).toBe(false);
    expect(await service.finalize(STORE, upload.id, 'Bearer local')).toMatchObject({ status: 'READY' });
    expect(process).toHaveBeenCalledTimes(1);
  });
});
