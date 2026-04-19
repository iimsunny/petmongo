import type { DiscoverPost } from '@/types/models';
import { buildUrl, request } from './client';

export const fetchDiscoverPosts = async (params: {
  category?: string;
  city?: string;
  q?: string;
} = {}): Promise<DiscoverPost[]> => {
  const normalized = {
    ...params,
    category: params.category && params.category !== '推荐' ? params.category : undefined,
  };
  const url = buildUrl('/api/discover', normalized);
  return request<DiscoverPost[]>(url);
};

export const createDiscoverPost = async (payload: {
  title: string;
  body?: string;
  category: string;
  tags?: string[];
  city?: string;
  postType?: 'image' | 'video';
  coverUrl?: string;
  mediaUrl?: string;
  authorId?: string;
}): Promise<DiscoverPost> => {
  return request('/api/discover', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
};
