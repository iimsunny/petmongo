import type { Resource } from '@/types/models';
import { buildUrl, request } from './client';

export const fetchResources = async (params: {
  city?: string;
  category?: string;
} = {}): Promise<Resource[]> => {
  const url = buildUrl('/api/resources', params);
  return request<Resource[]>(url);
};

export const createResource = async (payload: {
  name: string;
  category: string;
  city: string;
  locationHint?: string;
  safetyNote?: string;
  bestTime?: string;
  coverUrl?: string;
  submitterId?: string;
}): Promise<{ id: string; message: string }> => {
  return request('/api/resources', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
};
