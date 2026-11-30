import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'node:crypto';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { DatabaseService } from '../src/database/database.service';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app?.close();
  });

  it('requires authentication for private collections', () => {
    return request(app.getHttpServer()).get('/api/me/favorites').expect(401);
  });

  it('does not expose the old phone-only login route', () => {
    return request(app.getHttpServer()).post('/api/auth/one-click').expect(404);
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });
});

const describeWithDatabase =
  process.env.RUN_DB_TESTS === '1' ? describe : describe.skip;

describeWithDatabase('Resource aggregation (e2e)', () => {
  let app: INestApplication<App>;
  let db: DatabaseService;
  const resourceId = randomUUID();
  const cityId = randomUUID();
  const categoryId = randomUUID();
  const tagIds = [randomUUID(), randomUUID()];
  const city = 'ci-' + cityId;
  const category = 'ci-' + categoryId.slice(0, 12);
  const tags = ['ci-a-' + tagIds[0], 'ci-z-' + tagIds[1]];

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication();
    db = app.get(DatabaseService);
    await app.init();
    await db.query('INSERT INTO cities (id, name) VALUES ($1, $2)', [
      cityId,
      city,
    ]);
    await db.query('INSERT INTO categories (id, name) VALUES ($1, $2)', [
      categoryId,
      category,
    ]);
    await db.query(
      'INSERT INTO resources (id, name, category_id, city_id) VALUES ($1, $2, $3, $4)',
      [resourceId, 'Regression resource', categoryId, cityId],
    );
    await db.query('INSERT INTO tags (id, name) VALUES ($3, $4), ($1, $2)', [
      tagIds[0],
      tags[0],
      tagIds[1],
      tags[1],
    ]);
    await db.query(
      'INSERT INTO resource_tags (resource_id, tag_id) VALUES ($1, $3), ($1, $2)',
      [resourceId, ...tagIds],
    );
    await db.query(
      'INSERT INTO media_assets (id, resource_id, type, url, sort_order) VALUES ($1, $3, $4, $5, 2), ($2, $3, $4, $6, 1)',
      [randomUUID(), randomUUID(), resourceId, 'image', '/b.png', '/a.png'],
    );
  });

  afterAll(async () => {
    try {
      if (db) {
        await db.query('DELETE FROM resources WHERE id = $1', [resourceId]);
        await db.query('DELETE FROM tags WHERE id = ANY($1::uuid[])', [tagIds]);
        await db.query('DELETE FROM cities WHERE id = $1', [cityId]);
        await db.query('DELETE FROM categories WHERE id = $1', [categoryId]);
      }
    } finally {
      await app?.close();
    }
  });

  it('returns each tag once and keeps both media items in list and detail', async () => {
    const list = await request(app.getHttpServer())
      .get('/api/resources')
      .query({ city, category })
      .expect(200);
    const detail = await request(app.getHttpServer())
      .get('/api/resources/' + resourceId)
      .expect(200);

    const resources = list.body as Array<{
      id: string;
      tags: string[];
      media: Array<{ url: string }>;
    }>;
    expect(resources).toHaveLength(1);
    expect(resources[0]).toMatchObject({ id: resourceId, tags });
    expect(resources[0].media.map(({ url }) => url).sort()).toEqual([
      '/a.png',
      '/b.png',
    ]);
    expect(detail.body).toMatchObject({
      tags,
      media: [{ url: '/a.png' }, { url: '/b.png' }],
    });
  });
  it('opens the authenticated account favorites against the current schema', async () => {
    const userId = randomUUID();
    const token = await app.get(JwtService).signAsync({ sub: userId });
    await db.query(
      "INSERT INTO users (id, password_hash, password_salt) VALUES ($1, 'fixture', 'fixture')",
      [userId],
    );
    try {
      await request(app.getHttpServer())
        .post('/api/favorites')
        .set('Authorization', 'Bearer ' + token)
        .send({ targetType: 'resource', targetId: resourceId })
        .expect(200);
      const response = await request(app.getHttpServer())
        .get('/api/me/favorites')
        .set('Authorization', 'Bearer ' + token)
        .expect(200);
      const favorites = response.body as {
        resources: Array<{ id: string }>;
        posts: unknown[];
      };
      expect(favorites.resources).toHaveLength(1);
      expect(favorites.resources[0].id).toBe(resourceId);
      expect(favorites.posts).toEqual([]);
    } finally {
      await db.query('DELETE FROM users WHERE id = $1', [userId]);
    }
  });
});
