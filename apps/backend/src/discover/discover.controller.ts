import {
  PRIVATE_DISPLAY_NAME_PATTERN,
  publicDisplayName,
} from '../common/public-display-name';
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

type PostType = 'text' | 'image' | 'video';

const VALID_POST_TYPES: readonly PostType[] = ['text', 'image', 'video'];

interface CreatePostBody {
  title: string;
  authorName?: string;
  authorAvatarUrl?: string;
  coverUrl?: string;
  category: string;
  city?: string;
  tags?: string[];
  postType: PostType;
  imageUrls?: string[];
  videoUrl?: string;
  body?: string;
}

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
      liked: boolean;
      comment_count: string;
    }>(
      `
        SELECT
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
          p.created_at,
          ($4::uuid IS NOT NULL AND EXISTS (
            SELECT 1 FROM post_likes pl
            WHERE pl.user_id = $4::uuid AND pl.post_id = p.id
          )) AS liked,
          (SELECT COUNT(*) FROM post_comments c WHERE c.post_id = p.id) AS comment_count
        FROM discover_posts p
        WHERE ($1::text IS NULL OR p.category = $1)
          AND ($2::text IS NULL OR p.city = $2)
          AND (
            $3::text IS NULL OR
            p.title ILIKE '%' || $3 || '%' OR
            (p.author_name !~ $5::text AND p.author_name ILIKE '%' || $3 || '%') OR
            EXISTS (
              SELECT 1
              FROM unnest(COALESCE(p.tags, '{}'::text[])) AS tag
              WHERE tag ILIKE '%' || $3 || '%'
            )
          )
        ORDER BY p.created_at DESC
      `,
      [
        category || null,
        city || null,
        q || null,
        userId,
        PRIVATE_DISPLAY_NAME_PATTERN,
      ],
    );

    return rows.map((row) => ({
      id: row.id,
      title: row.title,
      authorId: row.author_id,
      authorName: publicDisplayName(row.author_name) ?? '匿名宠友',
      authorAvatarUrl: row.author_avatar_url,
      coverUrl: row.cover_url ?? deriveCover(row),
      imageUrls: row.image_urls ?? [],
      videoUrl: row.video_url,
      body: row.body,
      category: row.category,
      city: row.city,
      likes: row.likes,
      tags: row.tags || [],
      postType: row.post_type,
      createdAt: row.created_at,
      liked: !!row.liked,
      commentCount: Number(row.comment_count) || 0,
    }));
  }

  @Post()
  async createDiscoverPost(
    @CurrentUser() currentUser: AuthUser,
    @Body() body: CreatePostBody,
  ) {
    const {
      title,
      authorAvatarUrl,
      coverUrl,
      category,
      city,
      tags,
      postType,
      imageUrls,
      videoUrl,
      body: postBody,
    } = body;

    if (!title || !category) {
      throw new BadRequestException('title、category 为必填字段');
    }
    if (!VALID_POST_TYPES.includes(postType)) {
      throw new BadRequestException('postType 必须为 text / image / video');
    }

    const images = (imageUrls ?? []).filter((u): u is string => !!u);
    const video = videoUrl?.trim() || null;
    const text = postBody?.trim() || null;

    if (postType === 'text') {
      if (images.length > 0 || video) {
        throw new BadRequestException('文字帖不允许带图片或视频');
      }
      if (!text) {
        throw new BadRequestException('文字帖正文不能为空');
      }
    } else if (postType === 'image') {
      if (images.length === 0) {
        throw new BadRequestException('图文帖至少需要 1 张图片');
      }
      if (images.length > 9) {
        throw new BadRequestException('图文帖最多 9 张图片');
      }
      if (video) {
        throw new BadRequestException('图文帖不能同时带视频');
      }
    } else {
      if (!video) {
        throw new BadRequestException('视频帖必须提供视频地址');
      }
      if (images.length > 0) {
        throw new BadRequestException('视频帖不能同时带图片');
      }
    }

    let authorName = publicDisplayName(body.authorName);
    let avatarFromUser = authorAvatarUrl;
    if (!authorName || !avatarFromUser) {
      const rows = await this.databaseService.query<{
        nickname: string | null;
        avatar_url: string | null;
      }>(`SELECT nickname, avatar_url FROM users WHERE id = $1 LIMIT 1`, [
        currentUser.id,
      ]);
      const u = rows[0];
      if (u) {
        authorName = authorName || publicDisplayName(u.nickname);
        avatarFromUser = avatarFromUser || u.avatar_url || undefined;
      }
    }

    const computedCover =
      coverUrl?.trim() || (postType === 'image' ? images[0] : null) || null;

    const result = await this.databaseService.query<{ id: string }>(
      `
        INSERT INTO discover_posts (
          id,
          title,
          author_id,
          author_name,
          author_avatar_url,
          cover_url,
          post_type,
          image_urls,
          video_url,
          body,
          category,
          city,
          tags
        )
        VALUES (
          gen_random_uuid(),
          $1, $2, $3, $4,
          $5, $6,
          COALESCE($7::text[], '{}'::text[]),
          $8, $9, $10, $11,
          COALESCE($12::text[], '{}'::text[])
        )
        RETURNING id
      `,
      [
        title,
        currentUser.id,
        authorName ?? '匿名宠友',
        avatarFromUser || null,
        computedCover,
        postType,
        images,
        video,
        text,
        category,
        city || null,
        tags || [],
      ],
    );

    return {
      id: result[0].id,
      message: '发布成功',
    };
  }
}

function deriveCover(row: {
  cover_url: string | null;
  image_urls: string[] | null;
  post_type: string;
}): string | null {
  if (row.cover_url) return row.cover_url;
  if (row.post_type === 'image' && row.image_urls && row.image_urls[0]) {
    return row.image_urls[0];
  }
  return null;
}
