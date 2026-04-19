import type { User } from '@/types/models';
import { request } from './client';

export type AuthResult = {
  user: User;
  token: string;
};

export const oneClickLogin = async (payload: { phone: string }): Promise<AuthResult> =>
  request<AuthResult>('/api/auth/one-click', {
    method: 'POST',
    skipAuth: true,
    body: JSON.stringify(payload),
  });

export const login = async (payload: {
  identifier: string;
  password: string;
}): Promise<AuthResult> =>
  request<AuthResult>('/api/auth/login', {
    method: 'POST',
    skipAuth: true,
    body: JSON.stringify(payload),
  });

export const register = async (payload: {
  phone: string;
  password: string;
  nickname?: string;
  city?: string;
}): Promise<AuthResult> =>
  request<AuthResult>('/api/auth/register', {
    method: 'POST',
    skipAuth: true,
    body: JSON.stringify(payload),
  });
