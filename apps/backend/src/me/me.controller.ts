import { Controller, Get, Query } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthUser } from '../common/decorators/current-user.decorator';

@Controller('api/me')
export class MeController {
  constructor(private readonly databaseService: DatabaseService) {}

  @Get('posts')
  async listMyPosts(@CurrentUser() currentUser: AuthUser) {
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
    }>(
      `
        SELECT
          id,
          title,
          author_name,
          author_avatar_url,
          cover_url,
          media_url,
          category,
          city,
          likes,
          tags,
          post_type,
          created_at
        FROM discover_posts
        WHERE author_id = $1
        ORDER BY created_at DESC
      `,
      [currentUser.id],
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
    }));
  }

  @Get('resources')
  async listMyResources(
    @CurrentUser() currentUser: AuthUser,
    @Query('status') status?: string,
  ) {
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
      submission_status: string;
      submitted_at: string;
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
          COALESCE(array_remove(array_agg(DISTINCT t.name), NULL), '{}') AS tags,
          MAX(s.status) AS submission_status,
          MAX(s.created_at) AS submitted_at
        FROM submissions s
        JOIN resources r ON r.id = s.resource_id
        JOIN categories c ON r.category_id = c.id
        JOIN cities ci ON r.city_id = ci.id
        LEFT JOIN resource_tags rt ON rt.resource_id = r.id
        LEFT JOIN tags t ON t.id = rt.tag_id
        WHERE s.submitter_id = $1
          AND ($2::text IS NULL OR r.status = $2)
        GROUP BY r.id, c.name, ci.name
        ORDER BY MAX(s.created_at) DESC
      `,
      [currentUser.id, status || null],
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
      status: row.status,
      submittedAt: row.submitted_at,
    }));
  }
}
