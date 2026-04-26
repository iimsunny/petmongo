import { buildUrl, request } from './client';

export type FavoriteTarget = 'resource' | 'post';

export const addFavorite = async (
  targetType: FavoriteTarget,
  targetId: string,
): Promise<{ favorited: boolean }> => {
  return request('/api/favorites', {
    method: 'POST',
    body: JSON.stringify({ targetType, targetId }),
  });
};

export const removeFavorite = async (
  targetType: FavoriteTarget,
  targetId: string,
): Promise<{ favorited: boolean }> => {
  const url = buildUrl('/api/favorites', { targetType, targetId });
  return request(url, { method: 'DELETE' });
};

export const toggleFavorite = async (
  targetType: FavoriteTarget,
  targetId: string,
  current: boolean,
): Promise<boolean> => {
  if (current) {
    await removeFavorite(targetType, targetId);
    return false;
  }
  await addFavorite(targetType, targetId);
  return true;
};
