import type { Resource, DiscoverPost, UserBrief } from '@/types/models';
import { buildUrl, request } from './client';

export const fetchMyPosts = async (): Promise<DiscoverPost[]> => {
  return request<DiscoverPost[]>('/api/me/posts');
};

export const fetchMyLikes = async (): Promise<DiscoverPost[]> => {
  return request<DiscoverPost[]>('/api/me/likes');
};

export const fetchMyFollowing = async (): Promise<UserBrief[]> => {
  return request<UserBrief[]>('/api/me/following');
};

export const fetchMyFollowers = async (): Promise<UserBrief[]> => {
  return request<UserBrief[]>('/api/me/followers');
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
