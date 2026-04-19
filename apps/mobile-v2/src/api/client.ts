import Constants from 'expo-constants';

type Extra = { apiBaseUrl?: string };

const extra = (Constants.expoConfig?.extra ?? {}) as Extra;

const resolveBaseUrl = (): string => {
  const envUrl = process.env.EXPO_PUBLIC_API_BASE_URL;
  if (envUrl) return envUrl;
  if (extra.apiBaseUrl) return extra.apiBaseUrl;

  // Web 环境下默认走当前域名的 :3000
  if (typeof window !== 'undefined') {
    return 'http://localhost:3000';
  }

  // 手机/模拟器的兜底地址；上线时由 app.config.ts 的 extra.apiBaseUrl 覆盖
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

type RequestOptions = RequestInit & { parseJson?: boolean };

export const request = async <T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> => {
  const { parseJson = true, headers, ...rest } = options;
  const url = path.startsWith('http') ? path : `${API_BASE_URL}${path}`;
  const response = await fetch(url, {
    ...rest,
    headers: {
      'Content-Type': 'application/json',
      ...(headers ?? {}),
    },
  });

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(text || `HTTP ${response.status}`);
  }

  if (!parseJson) {
    return undefined as T;
  }

  return (await response.json()) as T;
};
