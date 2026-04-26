import {
  BadRequestException,
  Controller,
  Inject,
  ParseFilePipe,
  Post,
  UploadedFile,
  UseInterceptors,
  MaxFileSizeValidator,
  FileTypeValidator,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthUser } from '../common/decorators/current-user.decorator';
import { STORAGE_PROVIDER } from './storage.types';
import type { StorageProvider } from './storage.types';

const MAX_BYTES = 5 * 1024 * 1024;
const MAX_VIDEO_BYTES = 100 * 1024 * 1024;

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'video/mp4': 'mp4',
  'video/quicktime': 'mov',
  'video/webm': 'webm',
};

@Controller('api/uploads')
export class UploadsController {
  constructor(
    @Inject(STORAGE_PROVIDER) private readonly storage: StorageProvider,
  ) {}

  /**
   * 单图上传：multipart/form-data，字段名 `file`
   * 返回 { url, key, size, mimeType }
   *
   * 已被全局 JwtAuthGuard 默认保护，必须登录。
   * 限流：每分钟同一 IP 最多 30 次。
   */
  @Post('image')
  @Throttle({ default: { ttl: 60_000, limit: 30 } })
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_BYTES } }))
  async uploadImage(
    @CurrentUser() user: AuthUser | undefined,
    @UploadedFile(
      new ParseFilePipe({
        fileIsRequired: true,
        validators: [
          new MaxFileSizeValidator({
            maxSize: MAX_BYTES,
            message: '图片不能超过 5MB',
          }),
          new FileTypeValidator({
            fileType: /^image\/(jpeg|jpg|png|webp|gif)$/,
          }),
        ],
      }),
    )
    file: Express.Multer.File,
  ) {
    if (!user) {
      // 全局守卫已经拦了，这里再做一次防御（也方便未来可选公开）
      throw new BadRequestException('未登录');
    }

    const ext = MIME_TO_EXT[file.mimetype] ?? guessExt(file.originalname);
    const result = await this.storage.save(file.buffer, {
      mimeType: file.mimetype,
      ext,
      subdir: 'user',
    });
    return result;
  }

  /**
   * 单视频上传：multipart/form-data，字段名 `file`，限 100MB，仅 mp4/mov/webm
   */
  @Post('video')
  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: MAX_VIDEO_BYTES } }),
  )
  async uploadVideo(
    @CurrentUser() user: AuthUser | undefined,
    @UploadedFile(
      new ParseFilePipe({
        fileIsRequired: true,
        validators: [
          new MaxFileSizeValidator({
            maxSize: MAX_VIDEO_BYTES,
            message: '视频不能超过 100MB',
          }),
          new FileTypeValidator({
            fileType: /^video\/(mp4|quicktime|webm)$/,
          }),
        ],
      }),
    )
    file: Express.Multer.File,
  ) {
    if (!user) throw new BadRequestException('未登录');
    const ext = MIME_TO_EXT[file.mimetype] ?? guessExt(file.originalname);
    const result = await this.storage.save(file.buffer, {
      mimeType: file.mimetype,
      ext,
      subdir: 'user/video',
    });
    return result;
  }
}

const guessExt = (name?: string): string => {
  if (!name) return 'bin';
  const idx = name.lastIndexOf('.');
  if (idx < 0) return 'bin';
  return name.slice(idx + 1).toLowerCase();
};
