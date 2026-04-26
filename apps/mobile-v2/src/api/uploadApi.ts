import { Platform } from 'react-native';
import { API_BASE_URL, ApiError } from './client';
import { getAuthToken, onUnauthorized } from '@/store/sessionStore';

export type UploadedImage = {
  url: string;
  key: string;
  size: number;
  mimeType: string;
};

export type LocalImage = {
  uri: string;
  /** image-picker 返回的 mimeType，例如 image/jpeg */
  mimeType?: string;
  /** image-picker 返回的文件名 */
  fileName?: string;
};

export type LocalVideo = LocalImage;

const guessMime = (uri: string, hint?: string): string => {
  if (hint) return hint;
  const lower = uri.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.gif')) return 'image/gif';
  return 'image/jpeg';
};

const guessName = (uri: string, mime: string, hint?: string): string => {
  if (hint) return hint;
  const ext = mime.split('/')[1] ?? 'jpg';
  return `upload-${Date.now()}.${ext}`;
};

/**
 * 上传一张本地图片到 `/api/uploads/image`。
 * - Web：fetch(uri) -> blob，再 FormData append
 * - Native：FormData append { uri, name, type } 三件套
 *
 * 后续若切阿里云 OSS 直传，把这个函数内部改成请求 `/api/uploads/sts` 拿临时凭证再 PUT 到 OSS 即可，
 * 调用方（PublishScreen / ProfileEditScreen）一行不改。
 */
export const uploadImage = async (
  image: LocalImage,
): Promise<UploadedImage> => {
  const mime = guessMime(image.uri, image.mimeType);
  const name = guessName(image.uri, mime, image.fileName);

  const form = new FormData();

  if (Platform.OS === 'web') {
    const res = await fetch(image.uri);
    const blob = await res.blob();
    form.append('file', blob, name);
  } else {
    form.append('file', {
      uri: image.uri,
      name,
      type: mime,
      // RN 的 FormData 类型不完整，需要 cast；运行时这是合法的 multipart 三件套
    } as unknown as Blob);
  }

  const headers: Record<string, string> = {};
  const token = getAuthToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;
  // 注意：不要手动设 Content-Type，让 fetch 自动加 multipart boundary

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/api/uploads/image`, {
      method: 'POST',
      headers,
      body: form,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new ApiError(0, `上传失败：${msg}`);
  }

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    let message = `上传失败 (HTTP ${response.status})`;
    try {
      const parsed = JSON.parse(text) as {
        message?: string | string[];
        error?: string;
      };
      if (Array.isArray(parsed.message)) message = parsed.message.join('；');
      else if (parsed.message) message = parsed.message;
      else if (parsed.error) message = parsed.error;
    } catch {
      if (text) message = text;
    }
    if (response.status === 401) {
      await onUnauthorized();
    }
    throw new ApiError(response.status, message);
  }

  return (await response.json()) as UploadedImage;
};

const guessVideoMime = (uri: string, hint?: string): string => {
  if (hint) return hint;
  const lower = uri.toLowerCase();
  if (lower.endsWith('.mov')) return 'video/quicktime';
  if (lower.endsWith('.webm')) return 'video/webm';
  return 'video/mp4';
};

export const uploadVideo = async (
  video: LocalVideo,
): Promise<UploadedImage> => {
  const mime = guessVideoMime(video.uri, video.mimeType);
  const ext = mime.split('/')[1] === 'quicktime' ? 'mov' : mime.split('/')[1] ?? 'mp4';
  const name = video.fileName ?? `upload-${Date.now()}.${ext}`;

  const form = new FormData();
  if (Platform.OS === 'web') {
    const res = await fetch(video.uri);
    const blob = await res.blob();
    form.append('file', blob, name);
  } else {
    form.append('file', {
      uri: video.uri,
      name,
      type: mime,
    } as unknown as Blob);
  }

  const headers: Record<string, string> = {};
  const token = getAuthToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/api/uploads/video`, {
      method: 'POST',
      headers,
      body: form,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new ApiError(0, `上传失败：${msg}`);
  }

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    let message = `视频上传失败 (HTTP ${response.status})`;
    try {
      const parsed = JSON.parse(text) as {
        message?: string | string[];
        error?: string;
      };
      if (Array.isArray(parsed.message)) message = parsed.message.join('；');
      else if (parsed.message) message = parsed.message;
      else if (parsed.error) message = parsed.error;
    } catch {
      if (text) message = text;
    }
    if (response.status === 401) await onUnauthorized();
    throw new ApiError(response.status, message);
  }

  return (await response.json()) as UploadedImage;
};
