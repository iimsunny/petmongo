import { publicDisplayName } from '../common/public-display-name';
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { Public } from '../common/decorators/public.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthUser } from '../common/decorators/current-user.decorator';

@Controller('api/resources')
export class ResourcesController {
  constructor(private readonly databaseService: DatabaseService) {}

  @Get()
  @Public()
  async listResources(
    @CurrentUser() currentUser: AuthUser | undefined,
    @Query('city') city?: string,
    @Query('category') category?: string,
  ) {
    const userId = currentUser?.id ?? null;
    const rows = await this.databaseService.query<{
      id: string;
      name: string;
      category: string;
      city: string;
      cover_url: string | null;
      location_hint: string | null;
      safety_note: string | null;
      best_time: string | null;
      verified: boolean;
      status: string;
      tags: string[];
      favorited: boolean;
      media: Array<{
        id: string;
        type: string;
        url: string;
        thumbUrl: string | null;
        sortOrder: number;
      }>;
    }>(
      `
        SELECT
          r.id,
          r.name,
          c.name AS category,
          ci.name AS city,
          r.cover_url,
          r.location_hint,
          r.safety_note,
          r.best_time,
          r.verified,
          r.status,
          ARRAY(
            SELECT t.name
            FROM resource_tags rt
            JOIN tags t ON t.id = rt.tag_id
            WHERE rt.resource_id = r.id
            ORDER BY t.name
          ) AS tags,
          ($3::uuid IS NOT NULL AND EXISTS (
            SELECT 1 FROM favorites f
            WHERE f.user_id = $3::uuid
              AND f.target_type = 'resource'
              AND f.target_id = r.id
          )) AS favorited,
          COALESCE(
            json_agg(
              DISTINCT jsonb_build_object(
                'id', m.id,
                'type', m.type,
                'url', m.url,
                'thumbUrl', m.thumb_url,
                'sortOrder', m.sort_order
              )
            ) FILTER (WHERE m.id IS NOT NULL),
            '[]'
          ) AS media
        FROM resources r
        JOIN categories c ON r.category_id = c.id
        JOIN cities ci ON r.city_id = ci.id
        LEFT JOIN media_assets m ON m.resource_id = r.id
        WHERE ($1::text IS NULL OR ci.name = $1)
          AND ($2::text IS NULL OR c.name = $2)
          AND r.status != 'rejected'
        GROUP BY r.id, c.name, ci.name
        ORDER BY r.created_at DESC
      `,
      [city || null, category || null, userId],
    );

    return rows.map((row) => ({
      id: row.id,
      title: row.name,
      category: row.category,
      city: row.city,
      tags: row.tags || [],
      safety: row.safety_note,
      bestTime: row.best_time,
      locationHint: row.location_hint,
      verified: row.verified,
      coverUrl: row.cover_url,
      media: row.media || [],
      favorited: !!row.favorited,
    }));
  }

  @Get(':id')
  @Public()
  async getResource(
    @Param('id') id: string,
    @CurrentUser() currentUser: AuthUser | undefined,
  ) {
    const userId = currentUser?.id ?? null;
    const rows = await this.databaseService.query<{
      id: string;
      name: string;
      category: string;
      city: string;
      cover_url: string | null;
      location_hint: string | null;
      safety_note: string | null;
      best_time: string | null;
      verified: boolean;
      status: string;
      created_at: string;
      tags: string[];
      favorited: boolean;
      media: Array<{
        id: string;
        type: string;
        url: string;
        thumbUrl: string | null;
        sortOrder: number;
      }>;
      submitter_id: string | null;
      submitter_nickname: string | null;
      submitter_avatar_url: string | null;
    }>(
      `
        SELECT
          r.id,
          r.name,
          c.name AS category,
          ci.name AS city,
          r.cover_url,
          r.location_hint,
          r.safety_note,
          r.best_time,
          r.verified,
          r.status,
          r.created_at,
          ARRAY(
            SELECT t.name
            FROM resource_tags rt
            JOIN tags t ON t.id = rt.tag_id
            WHERE rt.resource_id = r.id
            ORDER BY t.name
          ) AS tags,
          ($2::uuid IS NOT NULL AND EXISTS (
            SELECT 1 FROM favorites f
            WHERE f.user_id = $2::uuid
              AND f.target_type = 'resource'
              AND f.target_id = r.id
          )) AS favorited,
          COALESCE(
            json_agg(
              DISTINCT jsonb_build_object(
                'id', m.id,
                'type', m.type,
                'url', m.url,
                'thumbUrl', m.thumb_url,
                'sortOrder', m.sort_order
              )
            ) FILTER (WHERE m.id IS NOT NULL),
            '[]'
          ) AS media,
          sub.submitter_id AS submitter_id,
          u.nickname AS submitter_nickname,
          u.avatar_url AS submitter_avatar_url
        FROM resources r
        JOIN categories c ON r.category_id = c.id
        JOIN cities ci ON r.city_id = ci.id
        LEFT JOIN media_assets m ON m.resource_id = r.id
        LEFT JOIN LATERAL (
          SELECT submitter_id
          FROM submissions
          WHERE resource_id = r.id
          ORDER BY created_at ASC
          LIMIT 1
        ) sub ON TRUE
        LEFT JOIN users u ON u.id = sub.submitter_id
        WHERE r.id = $1 AND r.status != 'rejected'
        GROUP BY r.id, c.name, ci.name, sub.submitter_id, u.nickname, u.avatar_url
        LIMIT 1
      `,
      [id, userId],
    );

    if (rows.length === 0) {
      throw new NotFoundException('资源不存在或已下线');
    }

    const row = rows[0];
    if (!row) {
      throw new NotFoundException('资源不存在或已下线');
    }
    const media = (row.media || [])
      .slice()
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

    return {
      id: row.id,
      title: row.name,
      category: row.category,
      city: row.city,
      tags: row.tags || [],
      safety: row.safety_note,
      bestTime: row.best_time,
      locationHint: row.location_hint,
      verified: row.verified,
      coverUrl: row.cover_url,
      createdAt: row.created_at,
      media,
      favorited: !!row.favorited,
      submitter: row.submitter_id
        ? {
            id: row.submitter_id,
            nickname: publicDisplayName(row.submitter_nickname),
            avatarUrl: row.submitter_avatar_url,
          }
        : null,
    };
  }

  @Post()
  async createResource(
    @CurrentUser() currentUser: AuthUser,
    @Body()
    body: {
      name: string;
      category: string;
      city: string;
      locationHint?: string;
      safetyNote?: string;
      bestTime?: string;
      coverUrl?: string;
      /** 资源图集，最多 9 张；首张同时作为 cover_url */
      imageUrls?: string[];
    },
  ) {
    const {
      name,
      category,
      city,
      locationHint,
      safetyNote,
      bestTime,
      coverUrl,
      imageUrls: rawImageUrls,
    } = body;
    const submitterId = currentUser.id;

    if (!name || !category || !city) {
      throw new BadRequestException('name、category、city 为必填字段');
    }

    const gallery = (rawImageUrls ?? [])
      .map((u) => (typeof u === 'string' ? u.trim() : ''))
      .filter(Boolean);
    if (gallery.length > 9) {
      throw new BadRequestException('资源图片最多 9 张');
    }
    const effectiveCover =
      gallery[0] ?? (coverUrl?.trim() || undefined) ?? null;

    // 获取或创建城市
    let cityRow = await this.databaseService.query<{ id: string }>(
      `SELECT id FROM cities WHERE name = $1 LIMIT 1`,
      [city],
    );

    if (cityRow.length === 0) {
      const newCity = await this.databaseService.query<{ id: string }>(
        `INSERT INTO cities (id, name) VALUES (gen_random_uuid(), $1) RETURNING id`,
        [city],
      );
      cityRow = newCity;
    }

    // 获取分类ID
    const categoryRow = await this.databaseService.query<{ id: string }>(
      `SELECT id FROM categories WHERE name = $1 LIMIT 1`,
      [category],
    );

    if (categoryRow.length === 0) {
      throw new BadRequestException(`分类 "${category}" 不存在`);
    }

    // 创建资源（状态为pending，等待审核）
    const resourceResult = await this.databaseService.query<{ id: string }>(
      `
        INSERT INTO resources (
          id,
          name,
          category_id,
          city_id,
          cover_url,
          location_hint,
          safety_note,
          best_time,
          status
        )
        VALUES (
          gen_random_uuid(),
          $1,
          $2,
          $3,
          $4,
          $5,
          $6,
          $7,
          'pending'
        )
        RETURNING id
      `,
      [
        name,
        categoryRow[0].id,
        cityRow[0].id,
        effectiveCover,
        locationHint || null,
        safetyNote || null,
        bestTime || null,
      ],
    );

    const resourceId = resourceResult[0].id;

    for (let i = 0; i < gallery.length; i++) {
      await this.databaseService.query(
        `
          INSERT INTO media_assets (id, resource_id, type, url, thumb_url, sort_order)
          VALUES (gen_random_uuid(), $1, 'image', $2, NULL, $3)
        `,
        [resourceId, gallery[i], i],
      );
    }

    // 创建提交记录
    if (submitterId) {
      await this.databaseService.query(
        `
          INSERT INTO submissions (
            id,
            resource_id,
            submitter_id,
            payload,
            status
          )
          VALUES (
            gen_random_uuid(),
            $1,
            $2,
            $3::jsonb,
            'pending'
          )
        `,
        [
          resourceId,
          submitterId,
          JSON.stringify({
            name,
            category,
            city,
            locationHint,
            safetyNote,
            bestTime,
            coverUrl: effectiveCover,
            imageUrls: gallery,
          }),
        ],
      );
    }

    return {
      id: resourceId,
      message: 'Resource submitted successfully, pending review',
    };
  }
}
