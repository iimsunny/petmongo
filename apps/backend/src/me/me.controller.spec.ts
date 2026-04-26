import { Test } from '@nestjs/testing';
import { MeController } from './me.controller';
import { DatabaseService } from '../database/database.service';
import type { AuthUser } from '../common/decorators/current-user.decorator';

const me: AuthUser = {
  id: '33333333-3333-3333-3333-333333333333',
  phone: '13900003333',
  email: null,
};

describe('MeController', () => {
  let controller: MeController;
  let dbQuery: jest.Mock;

  beforeEach(async () => {
    dbQuery = jest.fn();
    const moduleRef = await Test.createTestingModule({
      controllers: [MeController],
      providers: [{ provide: DatabaseService, useValue: { query: dbQuery } }],
    }).compile();
    controller = moduleRef.get(MeController);
  });

  it('listMyPosts queries by author_id and maps fields', async () => {
    dbQuery.mockResolvedValueOnce([
      {
        id: 'p1',
        title: 'walk in the park',
        author_name: 'me',
        author_avatar_url: null,
        cover_url: null,
        media_url: null,
        category: 'pet',
        city: 'shanghai',
        likes: 7,
        tags: ['fun'],
        post_type: 'image',
        created_at: '2026-01-01T00:00:00Z',
      },
    ]);

    const out = await controller.listMyPosts(me);
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({
      id: 'p1',
      title: 'walk in the park',
      authorName: 'me',
      likes: 7,
      tags: ['fun'],
    });
    const [, params] = dbQuery.mock.calls[0] as [string, unknown[]];
    expect(params).toEqual([me.id]);
  });

  it('listMyResources passes status filter and maps result', async () => {
    dbQuery.mockResolvedValueOnce([
      {
        id: 'r1',
        name: 'A nice lawn',
        category: 'grass',
        city: 'shanghai',
        cover_url: null,
        location_hint: null,
        safety_note: null,
        best_time: null,
        verified: false,
        status: 'pending',
        created_at: '2026-01-01T00:00:00Z',
        tags: [],
        submission_status: 'pending',
        submitted_at: '2026-01-01T00:00:00Z',
      },
    ]);

    const out = await controller.listMyResources(me, 'pending');
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({
      id: 'r1',
      title: 'A nice lawn',
      status: 'pending',
    });
    const [, params] = dbQuery.mock.calls[0] as [string, unknown[]];
    expect(params).toEqual([me.id, 'pending']);
  });

  it('listMyResources returns empty list when nothing submitted', async () => {
    dbQuery.mockResolvedValueOnce([]);
    const out = await controller.listMyResources(me);
    expect(out).toEqual([]);
    const [, params] = dbQuery.mock.calls[0] as [string, unknown[]];
    expect(params).toEqual([me.id, null]);
  });
});
