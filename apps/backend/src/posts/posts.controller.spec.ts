import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PostsController } from './posts.controller';
import { DatabaseService } from '../database/database.service';
import type { AuthUser } from '../common/decorators/current-user.decorator';

const me: AuthUser = {
  id: '11111111-1111-1111-1111-111111111111',
  phone: '13900001111',
  email: null,
};

const POST_ID = '22222222-2222-2222-2222-222222222222';

describe('PostsController', () => {
  let controller: PostsController;
  let dbQuery: jest.Mock;

  beforeEach(async () => {
    dbQuery = jest.fn();
    const moduleRef = await Test.createTestingModule({
      controllers: [PostsController],
      providers: [{ provide: DatabaseService, useValue: { query: dbQuery } }],
    }).compile();
    controller = moduleRef.get(PostsController);
  });

  describe('getPostDetail', () => {
    it('returns mapped detail with liked/followed flags', async () => {
      dbQuery.mockResolvedValueOnce([
        {
          id: POST_ID,
          title: 'hello',
          author_id: 'aaaa',
          author_name: 'A',
          author_avatar_url: null,
          cover_url: '/a.jpg',
          image_urls: ['/a.jpg', '/b.jpg'],
          video_url: null,
          body: 'body text',
          category: 'vlog',
          city: 'SH',
          likes: 3,
          tags: ['x'],
          post_type: 'image',
          created_at: '2026-01-01T00:00:00Z',
          liked: true,
          followed_author: false,
          comment_count: '5',
        },
      ]);

      const res = await controller.getPostDetail(me, POST_ID);
      expect(res.id).toBe(POST_ID);
      expect(res.imageUrls).toEqual(['/a.jpg', '/b.jpg']);
      expect(res.liked).toBe(true);
      expect(res.followedAuthor).toBe(false);
      expect(res.commentCount).toBe(5);
      expect(res.tags).toEqual(['x']);

      const [, params] = dbQuery.mock.calls[0] as [string, unknown[]];
      expect(params).toEqual([POST_ID, me.id]);
    });

    it('passes null userId when no current user', async () => {
      dbQuery.mockResolvedValueOnce([
        {
          id: POST_ID,
          title: 't',
          author_id: null,
          author_name: 'A',
          author_avatar_url: null,
          cover_url: null,
          image_urls: null,
          video_url: null,
          body: null,
          category: 'vlog',
          city: null,
          likes: 0,
          tags: null,
          post_type: 'text',
          created_at: '2026-01-01T00:00:00Z',
          liked: false,
          followed_author: false,
          comment_count: '0',
        },
      ]);

      const res = await controller.getPostDetail(undefined, POST_ID);
      expect(res.imageUrls).toEqual([]);
      expect(res.tags).toEqual([]);
      const [, params] = dbQuery.mock.calls[0] as [string, unknown[]];
      expect(params).toEqual([POST_ID, null]);
    });

    it('throws 404 when post not found', async () => {
      dbQuery.mockResolvedValueOnce([]);
      await expect(controller.getPostDetail(me, POST_ID)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('likePost', () => {
    it('inserts like and bumps counters when newly liked', async () => {
      dbQuery
        .mockResolvedValueOnce([{ id: POST_ID }]) // exists check
        .mockResolvedValueOnce([{ post_id: POST_ID }]) // insert returning
        .mockResolvedValueOnce([]) // update post likes
        .mockResolvedValueOnce([]); // update author likes_received_count

      await controller.likePost(me, POST_ID);
      expect(dbQuery).toHaveBeenCalledTimes(4);
    });

    it('is idempotent when like already exists', async () => {
      dbQuery
        .mockResolvedValueOnce([{ id: POST_ID }])
        .mockResolvedValueOnce([]); // insert produced 0 rows
      await controller.likePost(me, POST_ID);
      expect(dbQuery).toHaveBeenCalledTimes(2);
    });

    it('throws 404 when post not found', async () => {
      dbQuery.mockResolvedValueOnce([]);
      await expect(controller.likePost(me, POST_ID)).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(dbQuery).toHaveBeenCalledTimes(1);
    });
  });

  describe('unlikePost', () => {
    it('decrements counters when row was deleted', async () => {
      dbQuery
        .mockResolvedValueOnce([{ post_id: POST_ID }])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([]);
      await controller.unlikePost(me, POST_ID);
      expect(dbQuery).toHaveBeenCalledTimes(3);
    });

    it('is no-op when nothing was deleted', async () => {
      dbQuery.mockResolvedValueOnce([]);
      await controller.unlikePost(me, POST_ID);
      expect(dbQuery).toHaveBeenCalledTimes(1);
    });
  });

  describe('deletePost', () => {
    it('deletes favorites row, adjusts author likes_received, removes post', async () => {
      dbQuery
        .mockResolvedValueOnce([{ author_id: me.id, likes: 3 }])
        .mockResolvedValueOnce([]) // DELETE favorites
        .mockResolvedValueOnce([]) // UPDATE users
        .mockResolvedValueOnce([]); // DELETE discover_posts
      await controller.deletePost(me, POST_ID);
      expect(dbQuery).toHaveBeenCalledTimes(4);
    });

    it('throws 404 when post missing', async () => {
      dbQuery.mockResolvedValueOnce([]);
      await expect(controller.deletePost(me, POST_ID)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('forbids when not author', async () => {
      dbQuery.mockResolvedValueOnce([
        { author_id: '99999999-9999-9999-9999-999999999999', likes: 0 },
      ]);
      await expect(controller.deletePost(me, POST_ID)).rejects.toBeInstanceOf(
        ForbiddenException,
      );
    });

    it('forbids when author_id is null', async () => {
      dbQuery.mockResolvedValueOnce([{ author_id: null, likes: 0 }]);
      await expect(controller.deletePost(me, POST_ID)).rejects.toBeInstanceOf(
        ForbiddenException,
      );
    });
  });
});
