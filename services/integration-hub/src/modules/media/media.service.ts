import { BadRequestException, ConflictException, HttpException, Injectable, Logger, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { MediaConfig } from './media.config.js';
import { MediaStoreAccess } from './media.access.js';
import { MediaProcessor } from './media.processor.js';
import { MediaRepository, type MediaRecord } from './media.repository.js';
import { InvalidImage, MediaStorage } from './media.storage.js';

@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);
  private active = 0;
  constructor(private readonly config: MediaConfig, private readonly access: MediaStoreAccess,
    private readonly repository: MediaRepository, private readonly storage: MediaStorage, private readonly processor: MediaProcessor) {}

  private async authorize(store: string, authorization: string): Promise<void> {
    if (!this.config.enabled) throw new ServiceUnavailableException('Mídia não habilitada');
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(store)) throw new BadRequestException('Loja inválida');
    await this.access.assertOwner(store, authorization);
  }
  async create(storeId: string, type: string, bytes: number, authorization: string) {
    await this.authorize(storeId, authorization);
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(type) || !Number.isSafeInteger(bytes) || bytes < 1 || bytes > this.config.maxBytes) {
      throw new BadRequestException('Tipo ou tamanho não permitido');
    }
    const id = randomUUID();
    const record: MediaRecord = { id, storeId, key: `stores/${storeId}/${id}`, type, bytes, status: 'PENDING', expiresAt: Date.now() + this.config.urlSeconds * 1000 };
    const uploadUrl = await this.storage.sign(record.key, type, bytes);
    if (!await this.repository.reserve(record, this.config.storeQuota, Date.now())) throw new ConflictException('Cota de imagens da loja esgotada');
    return { id, status: record.status, uploadUrl, expiresAt: new Date(record.expiresAt).toISOString(), headers: { 'Content-Type': type }, bytes };
  }
  async status(store: string, id: string, authorization: string) {
    await this.authorize(store, authorization);
    return this.view(await this.get(store, id));
  }
  private async get(store: string, id: string): Promise<MediaRecord> {
    if (!/^[0-9a-f-]{36}$/i.test(id)) throw new NotFoundException('Mídia não encontrada');
    const record = await this.repository.get(store, id);
    if (!record) throw new NotFoundException('Mídia não encontrada');
    return record;
  }
  async finalize(store: string, id: string, authorization: string) {
    await this.authorize(store, authorization);
    let record = await this.get(store, id);
    if (record.status !== 'PENDING') return this.view(record);
    if (this.active >= 2) throw new HttpException('Processamento ocupado; tente novamente', 429);
    const token = randomUUID();
    if (!await this.repository.claim(store, id, token)) throw new ConflictException('Imagem em processamento');
    this.active++;
    try {
      record = await this.get(store, id);
      if (record.status !== 'PENDING') return this.view(record);
      if (Date.now() >= record.expiresAt) throw new InvalidImage('Upload expirado');
      const input = await this.storage.read(record.key, record.bytes);
      if (input.length > record.bytes) throw new InvalidImage('Arquivo acima do tamanho declarado');
      const { web, thumbnail } = await this.processor.process(input, record.type);
      // Each lock owner writes a separate generation: a stalled worker can never
      // overwrite the output later published by a successful retry.
      const key = `processed/${record.key}/${token}/web.webp`;
      const thumb = `processed/${record.key}/${token}/thumbnail.webp`;
      await this.storage.write(key, web);
      await this.storage.write(thumb, thumbnail);
      const ready: MediaRecord = { ...record, status: 'READY', url: `${this.config.publicBase}/${key}`, thumbnailUrl: `${this.config.publicBase}/${thumb}` };
      if (!await this.repository.finish(ready, token)) throw new ConflictException('Reserva de processamento expirada');
      await this.removeOriginal(record.key);
      return this.view(ready);
    } catch (error) {
      if (!(error instanceof InvalidImage)) throw error;
      const rejected: MediaRecord = { ...record, status: 'REJECTED', reason: error.message };
      if (!await this.repository.finish(rejected, token)) throw new ConflictException('Reserva de processamento expirada');
      await this.removeOriginal(record.key);
      return this.view(rejected);
    } finally {
      this.active--;
      await this.repository.unlock(store, id, token);
    }
  }
  private async removeOriginal(key: string): Promise<void> {
    try { await this.storage.remove(key); }
    catch { this.logger.warn('Original não removido; a política de lifecycle deve eliminá-lo'); }
  }
  private view(record: MediaRecord) {
    return { id: record.id, status: record.status, url: record.url, thumbnailUrl: record.thumbnailUrl, reason: record.reason };
  }
}
