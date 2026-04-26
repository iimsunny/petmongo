import { request } from './client';

export const followUser = async (userId: string): Promise<void> => {
  await request(`/api/users/${userId}/follow`, { method: 'POST' });
};

export const unfollowUser = async (userId: string): Promise<void> => {
  await request(`/api/users/${userId}/follow`, { method: 'DELETE' });
};
