import type { User } from '@/types/models';
import { request } from './client';

export const fetchUser = async (userId: string): Promise<User> =>
  request<User>(`/api/users/${userId}`);

export const updateUser = async (
  userId: string,
  payload: Partial<User>,
): Promise<User> =>
  request<User>(`/api/users/${userId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
