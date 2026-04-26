import type { Comment } from '@/types/models';
import { request } from './client';

export const fetchPostComments = async (
  postId: string,
): Promise<Comment[]> => {
  return request<Comment[]>(`/api/posts/${postId}/comments`);
};

export const createPostComment = async (
  postId: string,
  body: string,
): Promise<{ id: string; createdAt: string; message: string }> => {
  return request(`/api/posts/${postId}/comments`, {
    method: 'POST',
    body: JSON.stringify({ body }),
  });
};

export const deleteComment = async (commentId: string): Promise<void> => {
  await request(`/api/comments/${commentId}`, { method: 'DELETE' });
};
