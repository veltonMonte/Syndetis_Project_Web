import { Body, Controller, Get, HttpCode, Inject, Param, ParseUUIDPipe, Post, Req } from '@nestjs/common';
import { IsIn, IsInt, Min } from 'class-validator';
import { Roles } from '../../middleware/auth/auth.decorators.js';
import type { AuthenticatedRequest } from '../../middleware/auth/jwt-auth.guard.js';
import { MediaService } from './media.service.js';

export class CreateMediaDto {
  @IsIn(['image/jpeg', 'image/png', 'image/webp']) contentType: string;
  @IsInt() @Min(1) bytes: number;
}

@Controller('media/stores/:storeId/uploads')
@Roles('SELLER', 'ADMIN')
export class MediaController {
  constructor(@Inject(MediaService) private readonly media: MediaService) {}
  @Post()
  create(@Param('storeId', ParseUUIDPipe) store: string, @Body() body: CreateMediaDto, @Req() request: AuthenticatedRequest) {
    return this.media.create(store, body.contentType, body.bytes, request.headers.authorization ?? '');
  }
  @Post(':id/finalize')
  @HttpCode(200)
  finalize(@Param('storeId', ParseUUIDPipe) store: string, @Param('id', ParseUUIDPipe) id: string, @Req() request: AuthenticatedRequest) {
    return this.media.finalize(store, id, request.headers.authorization ?? '');
  }
  @Get(':id')
  status(@Param('storeId', ParseUUIDPipe) store: string, @Param('id', ParseUUIDPipe) id: string, @Req() request: AuthenticatedRequest) {
    return this.media.status(store, id, request.headers.authorization ?? '');
  }
}
