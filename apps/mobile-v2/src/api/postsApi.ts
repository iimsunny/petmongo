import type { DiscoverPostDetail } from '@/types/models';
import { request } from './client';

export const fetchPostDetail = async (
  id: string,
): Promise<DiscoverPostDetail> => {
  return request<DiscoverPostDetail>(`/api/posts/${id}`);
};

export const likePost = async (id: string): Promise<void> => {
  await request(`/api/posts/${id}/like`, { method: 'POST' });
};

export const unlikePost = async (id: string): Promise<void> => {
  await request(`/api/posts/${id}/like`, { method: 'DELETE' });
};

export const deletePost = async (id: string): Promise<void> => {
  await request(`/api/posts/${id}`, { method: 'DELETE' });
};

export type UpdatePostPayload = {
  title?: string;
  body?: string | null;
  category?: string;
  city?: string | null;
  tags?: string[];
  coverUrl?: string | null;
  imageUrls?: string[];
};

export const updatePost = async (
  id: string,
  payload: UpdatePostPayload,
): Promise<{ ok: boolean; message?: string }> => {
  return request(`/api/posts/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
};
