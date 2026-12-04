import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Reflector } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';
import request from 'supertest';
import sharp from 'sharp';
import { JwtAuthGuard } from '../src/middleware/auth/jwt-auth.guard.js';
import { JwtVerifier } from '../src/middleware/auth/jwt-verifier.service.js';
import { Env } from '../src/config/env.validation.js';
import { MediaController } from '../src/modules/media/media.controller.js';
import { MediaProcessor } from '../src/modules/media/media.processor.js';
import { MediaService } from '../src/modules/media/media.service.js';
import { FakeMediaStorage, mediaConfig, MemoryMediaRepository, STORE } from './media-fixtures.js';

describe('Media HTTP + real JWT + sharp + fake S3 (no external calls)', () => {
  let app: INestApplication; let seller: string; let customer: string; let badSignature: string;
  let storage: FakeMediaStorage; let repo: MemoryMediaRepository;
  const owner = '3fa85f64-5717-4562-b3fc-2c963f66afa6';
  const access = { assertOwner: vi.fn().mockResolvedValue(undefined) };
  const base = `/media/stores/${STORE}/uploads`;
  beforeAll(async () => {
    const pair = await generateKeyPair('RS256'); const other = await generateKeyPair('RS256');
    const token = (role: string, key = pair.privateKey) => new SignJWT({ sub: owner, role }).setProtectedHeader({ alg: 'RS256', kid: 'local' })
      .setIssuer('http://localhost:8081').setAudience('syndetis').setExpirationTime('1h').sign(key);
    seller = await token('SELLER'); customer = await token('CUSTOMER'); badSignature = await token('SELLER', other.privateKey);
    const resolver = createLocalJWKSet({ keys: [{ ...await exportJWK(pair.publicKey), kid: 'local', alg: 'RS256' }] });
    const config = mediaConfig(); repo = new MemoryMediaRepository(); storage = new FakeMediaStorage();
    const service = new MediaService(config, access, repo, storage, new MediaProcessor(config));
    const module = await Test.createTestingModule({ controllers: [MediaController], providers: [{ provide: MediaService, useValue: service }] }).compile();
    app = module.createNestApplication();
    app.useGlobalGuards(new JwtAuthGuard(new Reflector(), new JwtVerifier(resolver, new ConfigService<Env, true>(new Env()))));
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })); await app.init();
  });
  afterAll(async () => { await app?.close(); });
  beforeEach(() => { repo.records.clear(); storage.objects.clear(); storage.signed = []; access.assertOwner.mockReset().mockResolvedValue(undefined); });
  const post = (path: string, body: unknown = {}, token = seller) => request(app.getHttpServer()).post(path).set('Authorization', `Bearer ${token}`).send(body);

  it('blocks missing, forged, wrong-role tokens and another store before signing', async () => {
    expect((await request(app.getHttpServer()).post(base).send({})).status).toBe(401);
    expect((await post(base, { contentType: 'image/png', bytes: 200 }, badSignature)).status).toBe(401);
    expect((await post(base, { contentType: 'image/png', bytes: 200 }, customer)).status).toBe(403);
    access.assertOwner.mockRejectedValueOnce(new (await import('@nestjs/common')).ForbiddenException());
    expect((await post(base, { contentType: 'image/png', bytes: 200 })).status).toBe(403); expect(storage.signed).toHaveLength(0);
  });
  it('does not accept client keys, filenames, SVG or excessive declared size', async () => {
    for (const body of [{ contentType: 'image/png', bytes: 200, key: '../../other' }, { contentType: 'image/jpeg', bytes: 200, filename: 'fake.jpg' },
      { contentType: 'image/svg+xml', bytes: 200 }, { contentType: 'image/png', bytes: 99_999_999 }]) expect((await post(base, body)).status).toBe(400);
  });
  it('rejects an executable disguised as a JPEG and deletes the original', async () => {
    const data = Buffer.from('MZ-this-is-not-an-image');
    const upload = await post(base, { contentType: 'image/jpeg', bytes: data.length }); expect(upload.status).toBe(201);
    const key = storage.signed[0].key; storage.objects.set(key, data);
    const result = await post(`${base}/${upload.body.id}/finalize`);
    expect(result.body.status).toBe('REJECTED'); expect(result.body.url).toBeUndefined(); expect(storage.objects.has(key)).toBe(false);
  });
  it('recodes uploaded JPEG, strips EXIF, publishes two WebP variants and returns stable URLs', async () => {
    const data = await sharp({ create: { width: 400, height: 500, channels: 3, background: '#345678' } }).withExif({ IFD0: { Artist: 'secret' } }).jpeg().toBuffer();
    const upload = await post(base, { contentType: 'image/jpeg', bytes: data.length }); const key = storage.signed[0].key; storage.objects.set(key, data);
    const result = await post(`${base}/${upload.body.id}/finalize`); expect(result.body.status).toBe('READY');
    expect(result.body.url).toMatch(new RegExp(`^https://cdn.example.test/processed/${key}/[a-f0-9-]{36}/web.webp$`)); expect(storage.objects.has(key)).toBe(false);
    for (const data of storage.objects.values()) expect((await sharp(data).metadata()).exif).toBeUndefined();
    expect(storage.objects.size).toBe(2);
    expect((await post(`${base}/${upload.body.id}/finalize`)).body).toEqual(result.body);
    expect((await request(app.getHttpServer()).get(`${base}/${upload.body.id}`).set('Authorization', `Bearer ${seller}`)).body).toEqual(result.body);
  });
});
