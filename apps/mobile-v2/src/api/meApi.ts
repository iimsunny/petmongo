import type { Resource, DiscoverPost } from '@/types/models';
import { buildUrl, request } from './client';

export const fetchMyPosts = async (): Promise<DiscoverPost[]> => {
  return request<DiscoverPost[]>('/api/me/posts');
};

export const fetchMyResources = async (params: {
  status?: string;
} = {}): Promise<Resource[]> => {
  const url = buildUrl('/api/me/resources', params);
  return request<Resource[]>(url);
};

export type MyFavorites = {
  resources: Resource[];
  posts: DiscoverPost[];
};

export const fetchMyFavorites = async (
  type: 'all' | 'resource' | 'post' = 'all',
): Promise<MyFavorites> => {
  const url = buildUrl('/api/me/favorites', { type });
  return request<MyFavorites>(url);
};
