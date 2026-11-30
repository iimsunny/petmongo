import { publicDisplayName } from '../common/public-display-name';
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Query,
} from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthUser } from '../common/decorators/current-user.decorator';
import { Post } from '@nestjs/common';

type TargetType = 'resource' | 'post';

const isTargetType = (v: unknown): v is TargetType =>
  v === 'resource' || v === 'post';

@Controller('api')
export class FavoritesController {
  constructor(private readonly databaseService: DatabaseService) {}

  // GET /api/me/favorites?type=resource|post|all
  @Get('me/favorites')
  async listMyFavorites(
    @CurrentUser() currentUser: AuthUser,
    @Query('type') type?: string,
  ) {
    const wantResource = !type || type === 'all' || type === 'resource';
    const wantPost = !type || type === 'all' || type === 'post';

    const result: {
      resources: unknown[];
      posts: unknown[];
    } = { resources: [], posts: [] };

    if (wantResource) {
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
        favorited_at: string;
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
            COALESCE(array_remove(array_agg(DISTINCT t.name), NULL), '{}') AS tags,
            f.created_at AS favorited_at
          FROM favorites f
          JOIN resources r ON r.id = f.target_id
          JOIN categories c ON r.category_id = c.id
          JOIN cities ci ON r.city_id = ci.id
          LEFT JOIN resource_tags rt ON rt.resource_id = r.id
          LEFT JOIN tags t ON t.id = rt.tag_id
          WHERE f.user_id = $1
            AND f.target_type = 'resource'
            AND r.status != 'rejected'
          GROUP BY r.id, c.name, ci.name, f.created_at
          ORDER BY f.created_at DESC
        `,
        [currentUser.id],
      );

      result.resources = rows.map((row) => ({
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
        favoritedAt: row.favorited_at,
        favorited: true,
      }));
    }

    if (wantPost) {
      const rows = await this.databaseService.query<{
        id: string;
        title: string;
        author_name: string;
        author_avatar_url: string | null;
        cover_url: string | null;
        media_url: string | null;
        category: string;
        city: string | null;
        likes: number;
        tags: string[] | null;
        post_type: string;
        created_at: string;
        favorited_at: string;
      }>(
        `
          SELECT
            p.id,
            p.title,
            p.author_name,
            p.author_avatar_url,
            COALESCE(p.cover_url, p.image_urls[1]) AS cover_url,
            COALESCE(p.video_url, p.image_urls[1]) AS media_url,
            p.category,
            p.city,
            p.likes,
            p.tags,
            p.post_type,
            p.created_at,
            f.created_at AS favorited_at
          FROM favorites f
          JOIN discover_posts p ON p.id = f.target_id
          WHERE f.user_id = $1 AND f.target_type = 'post'
          ORDER BY f.created_at DESC
        `,
        [currentUser.id],
      );

      result.posts = rows.map((row) => ({
        id: row.id,
        title: row.title,
        authorName: publicDisplayName(row.author_name) ?? '匿名宠友',
        authorAvatarUrl: row.author_avatar_url,
        coverUrl: row.cover_url,
        mediaUrl: row.media_url,
        category: row.category,
        city: row.city,
        likes: row.likes,
        tags: row.tags || [],
        postType: row.post_type,
        createdAt: row.created_at,
        favoritedAt: row.favorited_at,
        favorited: true,
      }));
    }

    return result;
  }

  // POST /api/favorites { targetType, targetId }
  @Post('favorites')
  @HttpCode(200)
  async addFavorite(
    @CurrentUser() currentUser: AuthUser,
    @Body() body: { targetType?: string; targetId?: string },
  ) {
    const { targetType, targetId } = body;
    if (!isTargetType(targetType) || !targetId) {
      throw new BadRequestException('targetType / targetId 无效');
    }

    await this.databaseService.query(
      `
        INSERT INTO favorites (user_id, target_type, target_id)
        VALUES ($1, $2, $3)
        ON CONFLICT (user_id, target_type, target_id) DO NOTHING
      `,
      [currentUser.id, targetType, targetId],
    );

    return { favorited: true };
  }

  // DELETE /api/favorites?targetType=...&targetId=...
  @Delete('favorites')
  async removeFavorite(
    @CurrentUser() currentUser: AuthUser,
    @Query('targetType') targetType?: string,
    @Query('targetId') targetId?: string,
  ) {
    if (!isTargetType(targetType) || !targetId) {
      throw new BadRequestException('targetType / targetId 无效');
    }

    await this.databaseService.query(
      `
        DELETE FROM favorites
        WHERE user_id = $1 AND target_type = $2 AND target_id = $3
      `,
      [currentUser.id, targetType, targetId],
    );

    return { favorited: false };
  }
}
