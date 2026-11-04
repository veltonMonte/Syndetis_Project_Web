import { Module } from '@nestjs/common';
import { MediaConfig } from './media.config.js';
import { CoreMediaStoreAccess, MediaStoreAccess } from './media.access.js';
import { MediaController } from './media.controller.js';
import { MediaProcessor } from './media.processor.js';
import { MediaRepository, RedisMediaRepository } from './media.repository.js';
import { MediaService } from './media.service.js';
import { MediaStorage, S3MediaStorage } from './media.storage.js';

@Module({ controllers: [MediaController], providers: [MediaConfig, MediaProcessor, MediaService,
  { provide: MediaStoreAccess, useClass: CoreMediaStoreAccess },
  { provide: MediaRepository, useClass: RedisMediaRepository },
  { provide: MediaStorage, useClass: S3MediaStorage }], exports: [MediaService] })
export class MediaModule {}
