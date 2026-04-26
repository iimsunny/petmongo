import { BadRequestException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { FavoritesController } from './favorites.controller';
import { DatabaseService } from '../database/database.service';
import type { AuthUser } from '../common/decorators/current-user.decorator';

const me: AuthUser = {
  id: '11111111-1111-1111-1111-111111111111',
  phone: '13900001111',
  email: null,
};

describe('FavoritesController', () => {
  let controller: FavoritesController;
  let dbQuery: jest.Mock;

  beforeEach(async () => {
    dbQuery = jest.fn();
    const moduleRef = await Test.createTestingModule({
      controllers: [FavoritesController],
      providers: [{ provide: DatabaseService, useValue: { query: dbQuery } }],
    }).compile();
    controller = moduleRef.get(FavoritesController);
  });

  describe('addFavorite', () => {
    it('inserts a favorite row', async () => {
      dbQuery.mockResolvedValueOnce([]);
      const result = await controller.addFavorite(me, {
        targetType: 'resource',
        targetId: 'aaa',
      });
      expect(result).toEqual({ favorited: true });
      expect(dbQuery).toHaveBeenCalledTimes(1);
      const [, params] = dbQuery.mock.calls[0] as [string, unknown[]];
      expect(params).toEqual([me.id, 'resource', 'aaa']);
    });

    it.each([
      [{ targetType: 'wrong', targetId: 'a' }],
      [{ targetType: 'resource', targetId: '' }],
      [{ targetType: 'resource' }],
      [{}],
    ])('rejects bad payload %p', async (payload) => {
      await expect(
        controller.addFavorite(me, payload as never),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(dbQuery).not.toHaveBeenCalled();
    });
  });

  describe('removeFavorite', () => {
    it('deletes by composite key', async () => {
      dbQuery.mockResolvedValueOnce([]);
      const result = await controller.removeFavorite(me, 'post', 'bbb');
      expect(result).toEqual({ favorited: false });
      const [, params] = dbQuery.mock.calls[0] as [string, unknown[]];
      expect(params).toEqual([me.id, 'post', 'bbb']);
    });

    it('rejects bad params', async () => {
      await expect(
        controller.removeFavorite(me, 'wrong', 'x'),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('listMyFavorites', () => {
    it('returns both lists when type=all', async () => {
      dbQuery
        .mockResolvedValueOnce([
          {
            id: 'r1',
            name: 'lawn',
            category: 'grass',
            city: 'shanghai',
            cover_url: null,
            location_hint: null,
            safety_note: null,
            best_time: null,
            verified: true,
            status: 'approved',
            tags: ['x'],
            favorited_at: '2026-01-01T00:00:00Z',
          },
        ])
        .mockResolvedValueOnce([
          {
            id: 'p1',
            title: 'cute dog',
            author_name: 'a',
            author_avatar_url: null,
            cover_url: null,
            media_url: null,
            category: 'pet',
            city: null,
            likes: 0,
            tags: [],
            post_type: 'image',
            created_at: '2026-01-02T00:00:00Z',
            favorited_at: '2026-01-02T00:00:00Z',
          },
        ]);

      const result = await controller.listMyFavorites(me, 'all');
      expect(result.resources).toHaveLength(1);
      expect(result.posts).toHaveLength(1);
      expect(
        (result.resources as Array<{ favorited: boolean }>)[0].favorited,
      ).toBe(true);
      expect((result.posts as Array<{ favorited: boolean }>)[0].favorited).toBe(
        true,
      );
    });

    it('only queries resources when type=resource', async () => {
      dbQuery.mockResolvedValueOnce([]);
      const result = await controller.listMyFavorites(me, 'resource');
      expect(result.resources).toEqual([]);
      expect(result.posts).toEqual([]);
      expect(dbQuery).toHaveBeenCalledTimes(1);
    });

    it('only queries posts when type=post', async () => {
      dbQuery.mockResolvedValueOnce([]);
      const result = await controller.listMyFavorites(me, 'post');
      expect(result.resources).toEqual([]);
      expect(result.posts).toEqual([]);
      expect(dbQuery).toHaveBeenCalledTimes(1);
    });
  });
});
