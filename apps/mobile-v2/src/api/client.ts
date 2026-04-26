import Constants from 'expo-constants';
import { getAuthToken, onUnauthorized } from '@/store/sessionStore';

type Extra = { apiBaseUrl?: string };

const extra = (Constants.expoConfig?.extra ?? {}) as Extra;

const resolveBaseUrl = (): string => {
  const envUrl = process.env.EXPO_PUBLIC_API_BASE_URL;
  if (envUrl) return envUrl;
  if (extra.apiBaseUrl) return extra.apiBaseUrl;

  if (typeof window !== 'undefined') {
    return 'http://localhost:3000';
  }

  return 'http://localhost:3000';
};

export const API_BASE_URL = resolveBaseUrl();

if (__DEV__) {
  console.log('[petmongo] API_BASE_URL =', API_BASE_URL);
}

export const buildUrl = (
  path: string,
  params?: Record<string, string | number | boolean | null | undefined>,
): string => {
  const url = new URL(path, API_BASE_URL);
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, String(value));
      }
    });
  }
  return url.toString();
};

export const resolveMediaUrl = (value?: string | null): string | null => {
  if (!value) return null;
  return value.startsWith('/') ? `${API_BASE_URL}${encodeURI(value)}` : value;
};

type RequestOptions = RequestInit & {
  parseJson?: boolean;
  /** 设为 true 则不自动附加 Authorization 头（登录/注册接口用）。 */
  skipAuth?: boolean;
};

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly payload?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

const extractErrorMessage = async (response: Response): Promise<string> => {
  try {
    const text = await response.text();
    if (!text) return `HTTP ${response.status}`;
    try {
      const parsed = JSON.parse(text) as {
        message?: string | string[];
        error?: string;
      };
      if (Array.isArray(parsed.message)) return parsed.message.join('；');
      if (typeof parsed.message === 'string') return parsed.message;
      if (parsed.error) return parsed.error;
    } catch {
      return text;
    }
    return `HTTP ${response.status}`;
  } catch {
    return `HTTP ${response.status}`;
  }
};

export const request = async <T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> => {
  const { parseJson = true, skipAuth, headers, ...rest } = options;
  const url = path.startsWith('http') ? path : `${API_BASE_URL}${path}`;

  const finalHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(headers as Record<string, string> | undefined),
  };

  if (!skipAuth) {
    const token = getAuthToken();
    if (token) {
      finalHeaders['Authorization'] = `Bearer ${token}`;
    }
  }

  let response: Response;
  try {
    response = await fetch(url, { ...rest, headers: finalHeaders });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new ApiError(0, `网络异常：${msg}`);
  }

  if (!response.ok) {
    const message = await extractErrorMessage(response);
    if (response.status === 401 && !skipAuth) {
      await onUnauthorized();
    }
    throw new ApiError(response.status, message);
  }

  if (!parseJson) {
    return undefined as T;
  }

  // 204 No Content 或空 body：不能 JSON.parse（点赞/取消赞/关注/删评论等）
  const raw = await response.text();
  if (!raw.trim()) {
    return undefined as T;
  }
  try {
    return JSON.parse(raw) as T;
  } catch {
    throw new ApiError(response.status, '响应不是有效的 JSON');
  }
};
