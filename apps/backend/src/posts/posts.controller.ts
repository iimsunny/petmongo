import { publicDisplayName } from '../common/public-display-name';
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { Public } from '../common/decorators/public.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthUser } from '../common/decorators/current-user.decorator';

interface PostRow {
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
  followed_author: boolean;
  comment_count: string;
}

@Controller('api/posts')
export class PostsController {
  constructor(private readonly databaseService: DatabaseService) {}

  @Get(':id')
  @Public()
  async getPostDetail(
    @CurrentUser() currentUser: AuthUser | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    const userId = currentUser?.id ?? null;
    const rows = await this.databaseService.query<PostRow>(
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
          ($2::uuid IS NOT NULL AND EXISTS (
            SELECT 1 FROM post_likes pl
            WHERE pl.user_id = $2::uuid AND pl.post_id = p.id
          )) AS liked,
          ($2::uuid IS NOT NULL AND p.author_id IS NOT NULL AND EXISTS (
            SELECT 1 FROM follows f
            WHERE f.follower_id = $2::uuid AND f.following_id = p.author_id
          )) AS followed_author,
          (SELECT COUNT(*) FROM post_comments c WHERE c.post_id = p.id) AS comment_count
        FROM discover_posts p
        WHERE p.id = $1
        LIMIT 1
      `,
      [id, userId],
    );

    const row = rows[0];
    if (!row) {
      throw new NotFoundException('帖子不存在');
    }

    return {
      id: row.id,
      title: row.title,
      authorId: row.author_id,
      authorName: publicDisplayName(row.author_name) ?? '匿名宠友',
      authorAvatarUrl: row.author_avatar_url,
      coverUrl: row.cover_url,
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
      followedAuthor: !!row.followed_author,
      commentCount: Number(row.comment_count) || 0,
    };
  }

  /** 作者更新帖子文案/标签/城市/分类/视频封面（不改 post_type 与媒体主体） */
  @Patch(':id')
  async updatePost(
    @CurrentUser() currentUser: AuthUser,
    @Param('id', new ParseUUIDPipe()) postId: string,
    @Body()
    body: {
      title?: string;
      body?: string | null;
      category?: string;
      city?: string | null;
      tags?: string[];
      coverUrl?: string | null;
      imageUrls?: string[];
    },
  ) {
    const rows = await this.databaseService.query<{
      author_id: string | null;
      post_type: string;
    }>(
      `SELECT author_id, post_type FROM discover_posts WHERE id = $1 LIMIT 1`,
      [postId],
    );
    if (!rows[0]) throw new NotFoundException('帖子不存在');
    if (!rows[0].author_id || rows[0].author_id !== currentUser.id) {
      throw new ForbiddenException('只能编辑自己发布的帖子');
    }
    const postType = rows[0].post_type;

    if (body.imageUrls !== undefined) {
      if (postType !== 'image') {
        throw new BadRequestException('仅图文帖可修改图片列表');
      }
      const imgs = body.imageUrls.filter((u) => !!u?.trim());
      if (imgs.length < 1 || imgs.length > 9) {
        throw new BadRequestException('图文帖需 1～9 张图片');
      }
    }

    const sets: string[] = [];
    const vals: unknown[] = [];
    let n = 1;

    if (body.title !== undefined) {
      const t = body.title.trim();
      if (!t) throw new BadRequestException('标题不能为空');
      sets.push(`title = $${n++}`);
      vals.push(t);
    }
    if (body.body !== undefined) {
      sets.push(`body = $${n++}`);
      vals.push(body.body?.trim() || null);
    }
    if (body.category !== undefined) {
      const c = body.category.trim();
      if (!c) throw new BadRequestException('分类不能为空');
      sets.push(`category = $${n++}`);
      vals.push(c);
    }
    if (body.city !== undefined) {
      sets.push(`city = $${n++}`);
      vals.push(body.city?.trim() || null);
    }
    if (body.tags !== undefined) {
      sets.push(`tags = $${n++}`);
      vals.push(body.tags ?? []);
    }
    if (body.imageUrls !== undefined) {
      const imgs = body.imageUrls.map((u) => u.trim()).filter(Boolean);
      sets.push(`image_urls = $${n++}`);
      vals.push(imgs);
      sets.push(`cover_url = $${n++}`);
      vals.push(imgs[0] ?? null);
    } else if (body.coverUrl !== undefined) {
      sets.push(`cover_url = $${n++}`);
      vals.push(body.coverUrl?.trim() || null);
    }

    if (sets.length === 0) {
      return { ok: true, message: '无变更' };
    }

    vals.push(postId);
    await this.databaseService.query(
      `UPDATE discover_posts SET ${sets.join(', ')} WHERE id = $${n}`,
      vals,
    );

    return { ok: true, message: '已更新' };
  }

  @Post(':id/like')
  @HttpCode(HttpStatus.NO_CONTENT)
  async likePost(
    @CurrentUser() currentUser: AuthUser,
    @Param('id', new ParseUUIDPipe()) postId: string,
  ): Promise<void> {
    const exists = await this.databaseService.query<{ id: string }>(
      `SELECT id FROM discover_posts WHERE id = $1 LIMIT 1`,
      [postId],
    );
    if (!exists[0]) throw new NotFoundException('帖子不存在');

    const inserted = await this.databaseService.query<{ post_id: string }>(
      `
        INSERT INTO post_likes (user_id, post_id)
        VALUES ($1, $2)
        ON CONFLICT (user_id, post_id) DO NOTHING
        RETURNING post_id
      `,
      [currentUser.id, postId],
    );
    if (inserted.length > 0) {
      await this.databaseService.query(
        `UPDATE discover_posts SET likes = likes + 1 WHERE id = $1`,
        [postId],
      );
      await this.databaseService.query(
        `
          UPDATE users
          SET likes_received_count = likes_received_count + 1
          WHERE id = (SELECT author_id FROM discover_posts WHERE id = $1)
            AND id IS NOT NULL
        `,
        [postId],
      );
    }
  }

  @Delete(':id/like')
  @HttpCode(HttpStatus.NO_CONTENT)
  async unlikePost(
    @CurrentUser() currentUser: AuthUser,
    @Param('id', new ParseUUIDPipe()) postId: string,
  ): Promise<void> {
    const deleted = await this.databaseService.query<{ post_id: string }>(
      `
        DELETE FROM post_likes
        WHERE user_id = $1 AND post_id = $2
        RETURNING post_id
      `,
      [currentUser.id, postId],
    );
    if (deleted.length > 0) {
      await this.databaseService.query(
        `UPDATE discover_posts SET likes = GREATEST(likes - 1, 0) WHERE id = $1`,
        [postId],
      );
      await this.databaseService.query(
        `
          UPDATE users
          SET likes_received_count = GREATEST(likes_received_count - 1, 0)
          WHERE id = (SELECT author_id FROM discover_posts WHERE id = $1)
            AND id IS NOT NULL
        `,
        [postId],
      );
    }
  }

  /** 作者删除自己的帖子（级联清理点赞、评论；并清理「收藏帖子」记录） */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deletePost(
    @CurrentUser() currentUser: AuthUser,
    @Param('id', new ParseUUIDPipe()) postId: string,
  ): Promise<void> {
    const rows = await this.databaseService.query<{
      author_id: string | null;
      likes: number;
    }>(`SELECT author_id, likes FROM discover_posts WHERE id = $1 LIMIT 1`, [
      postId,
    ]);
    const row = rows[0];
    if (!row) throw new NotFoundException('帖子不存在');
    if (!row.author_id || row.author_id !== currentUser.id) {
      throw new ForbiddenException('只能删除自己发布的帖子');
    }

    await this.databaseService.query(
      `DELETE FROM favorites WHERE target_type = 'post' AND target_id = $1`,
      [postId],
    );

    await this.databaseService.query(
      `
        UPDATE users
        SET likes_received_count = GREATEST(COALESCE(likes_received_count, 0) - $2, 0)
        WHERE id = $1
      `,
      [row.author_id, row.likes],
    );

    await this.databaseService.query(
      `DELETE FROM discover_posts WHERE id = $1`,
      [postId],
    );
  }
}
