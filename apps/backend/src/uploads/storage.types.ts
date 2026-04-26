export interface SavedFile {
  /**
   * 客户端展示用的相对 URL，例如 `/media/2026/04/abc.jpg`
   * 切到 OSS 时，这里换成 OSS 的 https URL（绝对地址）。
   */
  url: string;
  /**
   * 后端再次定位资源用的 key，对本地实现 = 相对存储路径，对 OSS = object key
   */
  key: string;
  size: number;
  mimeType: string;
}

export interface StorageProvider {
  /**
   * 保存一份图片二进制，返回客户端可访问的 URL + 服务端定位用的 key
   */
  save(
    buffer: Buffer,
    opts: { mimeType: string; ext: string; subdir?: string },
  ): Promise<SavedFile>;

  /**
   * 删除（按 key 失效），失败可忽略
   */
  delete(key: string): Promise<void>;
}

export const STORAGE_PROVIDER = 'STORAGE_PROVIDER';
