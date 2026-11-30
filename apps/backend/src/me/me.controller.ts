import { publicDisplayName } from '../common/public-display-name';
import { Controller, Get, Query } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthUser } from '../common/decorators/current-user.decorator';

interface MyPostRow {
  id: string;
  title: string;
  author_id: string | null;
  author_name: string;
  author_avatar_url: string | null;
  cover_url: string | null;
  image_urls: string[] | null;
  video_url: string | null;
  body: string | null;
  category: string;
  city: string | null;
  likes: number;
  tags: string[] | null;
  post_type: string;
  created_at: string;
}

interface UserBriefRow {
  id: string;
  nickname: string | null;
  avatar_url: string | null;
  bio: string | null;
  city: string | null;
  followed_at: string;
}

const POST_FIELDS = `
  p.id,
  p.title,
  p.author_id,
  p.author_name,
  p.author_avatar_url,
  p.cover_url,
  p.image_urls,
  p.video_url,
  p.body,
  p.category,
  p.city,
  p.likes,
  p.tags,
  p.post_type,
  p.created_at
`;

const mapPost = (row: MyPostRow) => ({
  id: row.id,
  title: row.title,
  authorId: row.author_id,
  authorName: publicDisplayName(row.author_name) ?? '匿名宠友',
  authorAvatarUrl: row.author_avatar_url,
  coverUrl:
    row.cover_url ??
    (row.post_type === 'image' && row.image_urls && row.image_urls[0]
      ? row.image_urls[0]
      : null),
  imageUrls: row.image_urls ?? [],
  videoUrl: row.video_url,
  body: row.body,
  category: row.category,
  city: row.city,
  likes: row.likes,
  tags: row.tags || [],
  postType: row.post_type,
  createdAt: row.created_at,
});

@Controller('api/me')
export class MeController {
  constructor(private readonly databaseService: DatabaseService) {}

  @Get('posts')
  async listMyPosts(@CurrentUser() currentUser: AuthUser) {
    const rows = await this.databaseService.query<MyPostRow>(
      `
        SELECT ${POST_FIELDS}
        FROM discover_posts p
        WHERE p.author_id = $1
        ORDER BY p.created_at DESC
      `,
      [currentUser.id],
    );

    return rows.map(mapPost);
  }

  @Get('likes')
  async listMyLikes(@CurrentUser() currentUser: AuthUser) {
    const rows = await this.databaseService.query<MyPostRow>(
      `
        SELECT ${POST_FIELDS}
        FROM post_likes pl
        JOIN discover_posts p ON p.id = pl.post_id
        WHERE pl.user_id = $1
        ORDER BY pl.created_at DESC
      `,
      [currentUser.id],
    );

    return rows.map(mapPost);
  }

  @Get('following')
  async listFollowing(@CurrentUser() currentUser: AuthUser) {
    const rows = await this.databaseService.query<UserBriefRow>(
      `
        SELECT
          u.id, u.nickname, u.avatar_url, u.bio, u.city,
          f.created_at AS followed_at
        FROM follows f
        JOIN users u ON u.id = f.following_id
        WHERE f.follower_id = $1
        ORDER BY f.created_at DESC
      `,
      [currentUser.id],
    );
    return rows.map(mapUserBrief);
  }

  @Get('followers')
  async listFollowers(@CurrentUser() currentUser: AuthUser) {
    const rows = await this.databaseService.query<UserBriefRow>(
      `
        SELECT
          u.id, u.nickname, u.avatar_url, u.bio, u.city,
          f.created_at AS followed_at
        FROM follows f
        JOIN users u ON u.id = f.follower_id
        WHERE f.following_id = $1
        ORDER BY f.created_at DESC
      `,
      [currentUser.id],
    );
    return rows.map(mapUserBrief);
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

function mapUserBrief(row: UserBriefRow) {
  return {
    id: row.id,
    nickname: publicDisplayName(row.nickname),
    phone: null,
    avatarUrl: row.avatar_url,
    bio: row.bio,
    city: row.city,
    followedAt: row.followed_at,
  };
}
