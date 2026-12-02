import { Injectable } from '@nestjs/common';
import sharp from 'sharp';
import { MediaConfig } from './media.config.js';
import { InvalidImage } from './media.storage.js';

export function imageType(data: Buffer): string | undefined {
  if (data.length >= 3 && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) return 'image/jpeg';
  if (data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return 'image/png';
  if (data.length >= 12 && data.toString('ascii', 0, 4) === 'RIFF' && data.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  return undefined;
}

@Injectable()
export class MediaProcessor {
  constructor(private readonly config: MediaConfig) {}
  async process(data: Buffer, declaredType: string): Promise<{ web: Buffer; thumbnail: Buffer }> {
    if (!data.length || data.length > this.config.maxBytes) throw new InvalidImage('Tamanho inválido');
    if (imageType(data) !== declaredType) throw new InvalidImage('Os bytes não correspondem ao formato declarado');
    try {
      const input = sharp(data, { limitInputPixels: this.config.maxPixels, failOn: 'warning', animated: false });
      const meta = await input.metadata();
      if (!meta.width || !meta.height || meta.width > this.config.maxDimension || meta.height > this.config.maxDimension ||
          meta.width * meta.height > this.config.maxPixels || (meta.pages ?? 1) > 1) throw new InvalidImage('Dimensões ou animação não permitidas');
      // No keepMetadata/withMetadata: sharp strips EXIF, ICC, XMP and comments.
      const web = await input.rotate().resize({ width: 1920, height: 1920, fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
      const thumbnail = await sharp(web).resize(320, 320, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 75 }).toBuffer();
      return { web, thumbnail };
    } catch (error) {
      if (error instanceof InvalidImage) throw error;
      throw new InvalidImage('Imagem inválida ou não decodificável');
    }
  }
}
