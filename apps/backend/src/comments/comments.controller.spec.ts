import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { CommentsController } from './comments.controller';
import { DatabaseService } from '../database/database.service';
import type { AuthUser } from '../common/decorators/current-user.decorator';

const me: AuthUser = {
  id: '11111111-1111-1111-1111-111111111111',
  phone: '13900001111',
  email: null,
};
const other: AuthUser = {
  id: '99999999-9999-9999-9999-999999999999',
  phone: '13900009999',
  email: null,
};

const POST_ID = '22222222-2222-2222-2222-222222222222';
const COMMENT_ID = '33333333-3333-3333-3333-333333333333';

describe('CommentsController', () => {
  let controller: CommentsController;
  let dbQuery: jest.Mock;

  beforeEach(async () => {
    dbQuery = jest.fn();
    const moduleRef = await Test.createTestingModule({
      controllers: [CommentsController],
      providers: [{ provide: DatabaseService, useValue: { query: dbQuery } }],
    }).compile();
    controller = moduleRef.get(CommentsController);
  });

  describe('listComments', () => {
    it('maps rows and exposes isAuthor flag', async () => {
      dbQuery.mockResolvedValueOnce([
        {
          id: 'c1',
          post_id: POST_ID,
          user_id: 'u1',
          body: 'hi',
          created_at: '2026-01-01T00:00:00Z',
          user_nickname: 'Owner',
          user_phone: '13900000000',
          user_avatar_url: null,
          is_author: true,
        },
        {
          id: 'c2',
          post_id: POST_ID,
          user_id: 'u2',
          body: 'cool',
          created_at: '2026-01-02T00:00:00Z',
          user_nickname: null,
          user_phone: '13911111111',
          user_avatar_url: '/a.png',
          is_author: false,
        },
      ]);

      const res = await controller.listComments(POST_ID);
      expect(res).toHaveLength(2);
      expect(res[0].isAuthor).toBe(true);
      expect(res[1].isAuthor).toBe(false);
      expect(res[1].userAvatarUrl).toBe('/a.png');
    });
  });

  describe('createComment', () => {
    it('rejects empty body', async () => {
      await expect(
        controller.createComment(me, POST_ID, { body: '   ' }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(dbQuery).not.toHaveBeenCalled();
    });

    it('rejects too-long body', async () => {
      await expect(
        controller.createComment(me, POST_ID, { body: 'x'.repeat(501) }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('throws 404 when post missing', async () => {
      dbQuery.mockResolvedValueOnce([]); // post lookup
      await expect(
        controller.createComment(me, POST_ID, { body: 'hi' }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('inserts and returns id+createdAt', async () => {
      dbQuery
        .mockResolvedValueOnce([{ id: POST_ID }])
        .mockResolvedValueOnce([
          { id: COMMENT_ID, created_at: '2026-01-03T00:00:00Z' },
        ]);

      const res = await controller.createComment(me, POST_ID, {
        body: '  good post  ',
      });
      expect(res.id).toBe(COMMENT_ID);
      expect(res.createdAt).toBe('2026-01-03T00:00:00Z');
      const [, params] = dbQuery.mock.calls[1] as [string, unknown[]];
      expect(params).toEqual([POST_ID, me.id, 'good post']);
    });
  });

  describe('deleteComment', () => {
    it('throws 404 when comment missing', async () => {
      dbQuery.mockResolvedValueOnce([]);
      await expect(
        controller.deleteComment(me, COMMENT_ID),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('forbids when neither owner nor post author', async () => {
      dbQuery.mockResolvedValueOnce([
        { id: COMMENT_ID, user_id: other.id, post_author_id: other.id },
      ]);
      await expect(
        controller.deleteComment(me, COMMENT_ID),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('allows comment owner to delete', async () => {
      dbQuery
        .mockResolvedValueOnce([
          { id: COMMENT_ID, user_id: me.id, post_author_id: other.id },
        ])
        .mockResolvedValueOnce([]);
      await controller.deleteComment(me, COMMENT_ID);
      expect(dbQuery).toHaveBeenCalledTimes(2);
    });

    it('allows post author to delete others comments', async () => {
      dbQuery
        .mockResolvedValueOnce([
          { id: COMMENT_ID, user_id: other.id, post_author_id: me.id },
        ])
        .mockResolvedValueOnce([]);
      await controller.deleteComment(me, COMMENT_ID);
      expect(dbQuery).toHaveBeenCalledTimes(2);
    });
  });
});
