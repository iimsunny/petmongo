import { Injectable, Logger } from '@nestjs/common';
import { promises as fs } from 'fs';
import { join } from 'path';
import { randomUUID } from 'crypto';
import type { StorageProvider, SavedFile } from './storage.types';

/**
 * 本地文件系统存储：
 *   写入 `<cwd>/public/media/<yyyy>/<mm>/<uuid>.<ext>`
 *   通过 ServeStaticModule 暴露为 `/media/...`
 *
 * 后续切阿里云 OSS 时，新增一个 OssStorageProvider 实现同一接口，
 * 在 UploadsModule 里换 `useClass` 即可，Controller 与前端零改动。
 */
@Injectable()
export class LocalStorageProvider implements StorageProvider {
  private readonly logger = new Logger(LocalStorageProvider.name);
  private readonly rootDir = join(process.cwd(), 'public', 'media');
  private readonly publicPrefix = '/media';

  async save(
    buffer: Buffer,
    opts: { mimeType: string; ext: string; subdir?: string },
  ): Promise<SavedFile> {
    const now = new Date();
    const yyyy = String(now.getUTCFullYear());
    const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
    const safeExt = sanitizeExt(opts.ext);
    const filename = `${randomUUID()}.${safeExt}`;

    const subdir = sanitizeSubdir(opts.subdir);
    const relParts = [yyyy, mm, ...(subdir ? [subdir] : []), filename];
    const absDir = join(this.rootDir, ...relParts.slice(0, -1));
    const absPath = join(absDir, filename);

    await fs.mkdir(absDir, { recursive: true });
    await fs.writeFile(absPath, buffer);

    const key = relParts.join('/');
    const url = `${this.publicPrefix}/${key}`;
    this.logger.log(`saved ${url} (${buffer.length} bytes)`);

    return {
      url,
      key,
      size: buffer.length,
      mimeType: opts.mimeType,
    };
  }

  async delete(key: string): Promise<void> {
    const safe = sanitizeKey(key);
    if (!safe) return;
    const absPath = join(this.rootDir, safe);
    try {
      await fs.unlink(absPath);
    } catch (err) {
      this.logger.warn(
        `delete failed: ${safe} (${err instanceof Error ? err.message : err})`,
      );
    }
  }
}

const sanitizeExt = (ext: string): string => {
  const cleaned = ext.toLowerCase().replace(/[^a-z0-9]/g, '');
  return cleaned.length > 0 && cleaned.length <= 5 ? cleaned : 'bin';
};

const sanitizeSubdir = (sub?: string): string | undefined => {
  if (!sub) return undefined;
  const cleaned = sub.replace(/[^a-zA-Z0-9_-]/g, '');
  return cleaned.length > 0 ? cleaned : undefined;
};

/**
 * 防止 ../../ 路径穿越；只允许 a-zA-Z0-9._-/ 这些字符
 */
const sanitizeKey = (key: string): string | null => {
  if (!key) return null;
  if (key.includes('..')) return null;
  if (!/^[a-zA-Z0-9._\-/]+$/.test(key)) return null;
  return key;
};
