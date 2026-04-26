import type { DiscoverPost, PostType } from '@/types/models';
import { buildUrl, request } from './client';

export const fetchDiscoverPosts = async (params: {
  category?: string;
  city?: string;
  q?: string;
} = {}): Promise<DiscoverPost[]> => {
  const normalized = {
    ...params,
    category:
      params.category && params.category !== '推荐' ? params.category : undefined,
  };
  const url = buildUrl('/api/discover', normalized);
  return request<DiscoverPost[]>(url);
};

export type CreateDiscoverPostPayload = {
  title: string;
  category: string;
  postType: PostType;
  imageUrls?: string[];
  videoUrl?: string | null;
  body?: string | null;
  coverUrl?: string | null;
  city?: string;
  tags?: string[];
};

export const createDiscoverPost = async (
  payload: CreateDiscoverPostPayload,
): Promise<{ id: string; message: string }> => {
  return request('/api/discover', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
};
