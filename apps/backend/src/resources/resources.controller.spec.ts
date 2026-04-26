import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ResourcesController } from './resources.controller';
import { DatabaseService } from '../database/database.service';
import type { AuthUser } from '../common/decorators/current-user.decorator';

const me: AuthUser = {
  id: '22222222-2222-2222-2222-222222222222',
  phone: '13900002222',
  email: null,
};

describe('ResourcesController', () => {
  let controller: ResourcesController;
  let dbQuery: jest.Mock;

  beforeEach(async () => {
    dbQuery = jest.fn();
    const moduleRef = await Test.createTestingModule({
      controllers: [ResourcesController],
      providers: [{ provide: DatabaseService, useValue: { query: dbQuery } }],
    }).compile();
    controller = moduleRef.get(ResourcesController);
  });

  describe('listResources', () => {
    it('forwards filters and viewer id; maps favorited flag', async () => {
      dbQuery.mockResolvedValueOnce([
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
          favorited: true,
          media: [],
        },
      ]);

      const out = await controller.listResources(me, 'shanghai', 'grass');
      expect(out).toHaveLength(1);
      expect(out[0]).toMatchObject({
        id: 'r1',
        title: 'lawn',
        favorited: true,
      });
      const [, params] = dbQuery.mock.calls[0] as [string, unknown[]];
      expect(params).toEqual(['shanghai', 'grass', me.id]);
    });

    it('passes null viewer id when no user is attached', async () => {
      dbQuery.mockResolvedValueOnce([]);
      await controller.listResources(undefined, undefined, undefined);
      const [, params] = dbQuery.mock.calls[0] as [string, unknown[]];
      expect(params).toEqual([null, null, null]);
    });
  });

  describe('getResource', () => {
    it('throws 404 when row not found', async () => {
      dbQuery.mockResolvedValueOnce([]);
      await expect(
        controller.getResource('missing', undefined),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('returns mapped detail with submitter and favorited flag', async () => {
      dbQuery.mockResolvedValueOnce([
        {
          id: 'r1',
          name: 'lawn',
          category: 'grass',
          city: 'shanghai',
          cover_url: null,
          location_hint: 'corner of A & B',
          safety_note: 'beware of bees',
          best_time: 'morning',
          verified: false,
          status: 'pending',
          created_at: '2026-01-01T00:00:00Z',
          tags: ['t'],
          favorited: false,
          media: [
            {
              id: 'm1',
              type: 'image',
              url: '/a.jpg',
              thumbUrl: null,
              sortOrder: 0,
            },
          ],
          submitter_id: 'u1',
          submitter_nickname: 'alice',
          submitter_avatar_url: null,
        },
      ]);
      const out = await controller.getResource('r1', me);
      expect(out.title).toBe('lawn');
      expect(out.favorited).toBe(false);
      expect(out.submitter).toEqual({
        id: 'u1',
        nickname: 'alice',
        avatarUrl: null,
      });
      expect(out.media).toHaveLength(1);
      const [, params] = dbQuery.mock.calls[0] as [string, unknown[]];
      expect(params).toEqual(['r1', me.id]);
    });
  });

  describe('createResource', () => {
    it('rejects when required fields missing', async () => {
      await expect(
        controller.createResource(me, {
          name: '',
          category: '',
          city: '',
        } as never),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('reuses city, looks up category, inserts resource + submission', async () => {
      // 1) city lookup -> existing
      dbQuery.mockResolvedValueOnce([{ id: 'city-1' }]);
      // 2) category lookup -> existing
      dbQuery.mockResolvedValueOnce([{ id: 'cat-1' }]);
      // 3) insert resource -> id
      dbQuery.mockResolvedValueOnce([{ id: 'res-1' }]);
      // 4) insert submission
      dbQuery.mockResolvedValueOnce([]);

      const result = await controller.createResource(me, {
        name: 'lawn',
        category: 'grass',
        city: 'shanghai',
      });
      expect(result.id).toBe('res-1');
      expect(dbQuery).toHaveBeenCalledTimes(4);
    });

    it('creates a new city when not found', async () => {
      dbQuery.mockResolvedValueOnce([]); // city lookup empty
      dbQuery.mockResolvedValueOnce([{ id: 'city-new' }]); // city insert
      dbQuery.mockResolvedValueOnce([{ id: 'cat-1' }]); // category lookup
      dbQuery.mockResolvedValueOnce([{ id: 'res-2' }]); // resource insert
      dbQuery.mockResolvedValueOnce([]); // submission

      const result = await controller.createResource(me, {
        name: 'lawn',
        category: 'grass',
        city: 'newcity',
      });
      expect(result.id).toBe('res-2');
      expect(dbQuery).toHaveBeenCalledTimes(5);
    });

    it('rejects when category not found', async () => {
      dbQuery.mockResolvedValueOnce([{ id: 'city-1' }]);
      dbQuery.mockResolvedValueOnce([]); // category not found
      await expect(
        controller.createResource(me, {
          name: 'lawn',
          category: 'unknown',
          city: 'shanghai',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });
});
