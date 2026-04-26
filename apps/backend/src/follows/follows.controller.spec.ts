import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { FollowsController } from './follows.controller';
import { DatabaseService } from '../database/database.service';
import type { AuthUser } from '../common/decorators/current-user.decorator';

const me: AuthUser = {
  id: '11111111-1111-1111-1111-111111111111',
  phone: '13900001111',
  email: null,
};
const target = '22222222-2222-2222-2222-222222222222';

describe('FollowsController', () => {
  let controller: FollowsController;
  let dbQuery: jest.Mock;

  beforeEach(async () => {
    dbQuery = jest.fn();
    const moduleRef = await Test.createTestingModule({
      controllers: [FollowsController],
      providers: [{ provide: DatabaseService, useValue: { query: dbQuery } }],
    }).compile();
    controller = moduleRef.get(FollowsController);
  });

  describe('followUser', () => {
    it('rejects self-follow', async () => {
      await expect(controller.followUser(me, me.id)).rejects.toBeInstanceOf(
        BadRequestException,
      );
      expect(dbQuery).not.toHaveBeenCalled();
    });

    it('throws 404 when target user not found', async () => {
      dbQuery.mockResolvedValueOnce([]);
      await expect(controller.followUser(me, target)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('inserts follow row and bumps both counters', async () => {
      dbQuery
        .mockResolvedValueOnce([{ id: target }])
        .mockResolvedValueOnce([{ follower_id: me.id }])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([]);
      await controller.followUser(me, target);
      expect(dbQuery).toHaveBeenCalledTimes(4);
      const [, p2] = dbQuery.mock.calls[2] as [string, unknown[]];
      const [, p3] = dbQuery.mock.calls[3] as [string, unknown[]];
      expect(p2).toEqual([me.id]);
      expect(p3).toEqual([target]);
    });

    it('is idempotent when already followed', async () => {
      dbQuery
        .mockResolvedValueOnce([{ id: target }])
        .mockResolvedValueOnce([]); // insert returned nothing
      await controller.followUser(me, target);
      expect(dbQuery).toHaveBeenCalledTimes(2);
    });
  });

  describe('unfollowUser', () => {
    it('decrements counters when row deleted', async () => {
      dbQuery
        .mockResolvedValueOnce([{ follower_id: me.id }])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([]);
      await controller.unfollowUser(me, target);
      expect(dbQuery).toHaveBeenCalledTimes(3);
    });

    it('is no-op when not following', async () => {
      dbQuery.mockResolvedValueOnce([]);
      await controller.unfollowUser(me, target);
      expect(dbQuery).toHaveBeenCalledTimes(1);
    });
  });
});
