import type { Resource, ResourceDetail } from '@/types/models';
import { buildUrl, request } from './client';

export const fetchResources = async (params: {
  city?: string;
  category?: string;
} = {}): Promise<Resource[]> => {
  const url = buildUrl('/api/resources', params);
  return request<Resource[]>(url);
};

export const fetchResourceById = async (
  id: string,
): Promise<ResourceDetail> => {
  return request<ResourceDetail>(`/api/resources/${id}`);
};

export const createResource = async (payload: {
  name: string;
  category: string;
  city: string;
  locationHint?: string;
  safetyNote?: string;
  bestTime?: string;
  coverUrl?: string;
  /** 图集 URL，最多 9 张；首张作为封面 */
  imageUrls?: string[];
  submitterId?: string;
}): Promise<{ id: string; message: string }> => {
  return request('/api/resources', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
};
