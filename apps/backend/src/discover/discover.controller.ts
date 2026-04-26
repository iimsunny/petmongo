import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Post,
  Query,
} from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { Public } from '../common/decorators/public.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthUser } from '../common/decorators/current-user.decorator';

@Controller('api/discover')
export class DiscoverController {
  constructor(private readonly databaseService: DatabaseService) {}

  @Get()
  @Public()
  async listDiscoverPosts(
    @CurrentUser() currentUser: AuthUser | undefined,
    @Query('category') category?: string,
    @Query('city') city?: string,
    @Query('q') q?: string,
  ) {
    const userId = currentUser?.id ?? null;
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
      favorited: boolean;
    }>(
      `
        SELECT
          p.id,
          p.title,
          p.author_name,
          p.author_avatar_url,
          p.cover_url,
          p.media_url,
          p.category,
          p.city,
          p.likes,
          p.tags,
          p.post_type,
          p.created_at,
          ($4::uuid IS NOT NULL AND EXISTS (
            SELECT 1 FROM favorites f
            WHERE f.user_id = $4::uuid
              AND f.target_type = 'post'
              AND f.target_id = p.id
          )) AS favorited
        FROM discover_posts p
        WHERE ($1::text IS NULL OR p.category = $1)
          AND ($2::text IS NULL OR p.city = $2)
          AND (
            $3::text IS NULL OR
            p.title ILIKE '%' || $3 || '%' OR
            p.author_name ILIKE '%' || $3 || '%' OR
            EXISTS (
              SELECT 1
              FROM unnest(COALESCE(p.tags, '{}'::text[])) AS tag
              WHERE tag ILIKE '%' || $3 || '%'
            )
          )
        ORDER BY p.created_at DESC
      `,
      [category || null, city || null, q || null, userId],
    );

    return rows.map((row) => ({
      id: row.id,
      title: row.title,
      authorName: row.author_name,
      authorAvatarUrl: row.author_avatar_url,
      coverUrl: row.cover_url,
      mediaUrl: row.media_url,
      category: row.category,
      city: row.city,
      likes: row.likes,
      tags: row.tags || [],
      postType: row.post_type,
      createdAt: row.created_at,
      favorited: !!row.favorited,
    }));
  }

  @Post()
  async createDiscoverPost(
    @CurrentUser() currentUser: AuthUser,
    @Body()
    body: {
      title: string;
      authorName?: string;
      authorAvatarUrl?: string;
      coverUrl?: string;
      mediaUrl?: string;
      category: string;
      city?: string;
      tags?: string[];
      postType?: string;
    },
  ) {
    const {
      title,
      authorAvatarUrl,
      coverUrl,
      mediaUrl,
      category,
      city,
      tags,
      postType,
    } = body;

    if (!title || !category) {
      throw new BadRequestException('title、category 为必填字段');
    }

    let authorName = body.authorName?.trim();
    let avatarFromUser = authorAvatarUrl;
    if (!authorName || !avatarFromUser) {
      const rows = await this.databaseService.query<{
        nickname: string | null;
        phone: string | null;
        avatar_url: string | null;
      }>(
        `SELECT nickname, phone, avatar_url FROM users WHERE id = $1 LIMIT 1`,
        [currentUser.id],
      );
      const u = rows[0];
      if (u) {
        authorName = authorName || u.nickname || u.phone || '匿名';
        avatarFromUser = avatarFromUser || u.avatar_url || undefined;
      } else {
        authorName = authorName || '匿名';
      }
    }

    const result = await this.databaseService.query<{ id: string }>(
      `
        INSERT INTO discover_posts (
          id,
          title,
          author_id,
          author_name,
          author_avatar_url,
          cover_url,
          media_url,
          category,
          city,
          tags,
          post_type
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
          $8,
          COALESCE($9::text[], '{}'::text[]),
          COALESCE($10, 'image')
        )
        RETURNING id
      `,
      [
        title,
        currentUser.id,
        authorName,
        avatarFromUser || null,
        coverUrl || null,
        mediaUrl || null,
        category,
        city || null,
        tags || [],
        postType || 'image',
      ],
    );

    return {
      id: result[0].id,
      message: '发布成功',
    };
  }
}
