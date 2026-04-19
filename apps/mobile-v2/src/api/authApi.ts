import type { User } from '@/types/models';
import { request } from './client';

export const oneClickLogin = async (payload: { phone: string }): Promise<User> => {
  try {
    return await request<User>('/api/auth/one-click', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (/Network request failed|fetch failed/i.test(msg)) {
      throw new Error('无法连接到服务器，请检查网络或后端是否已启动');
    }
    throw err;
  }
};

export const login = async (payload: {
  identifier: string;
  password: string;
}): Promise<User> =>
  request<User>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const register = async (payload: {
  phone: string;
  password: string;
  nickname?: string;
  city?: string;
}): Promise<User> =>
  request<User>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
