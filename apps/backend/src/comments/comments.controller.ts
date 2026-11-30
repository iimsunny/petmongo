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
  Post,
} from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { Public } from '../common/decorators/public.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthUser } from '../common/decorators/current-user.decorator';

interface CommentRow {
  id: string;
  post_id: string;
  user_id: string | null;
  body: string;
  created_at: string;
  user_nickname: string | null;
  user_avatar_url: string | null;
  is_author: boolean;
}

const MAX_COMMENT_LEN = 500;

@Controller('api')
export class CommentsController {
  constructor(private readonly databaseService: DatabaseService) {}

  /**
   * 列出某帖子的评论。
   * 排序规则：作者本人评论置顶（按时间倒序），其他评论按时间倒序。
   */
  @Get('posts/:id/comments')
  @Public()
  async listComments(@Param('id', new ParseUUIDPipe()) postId: string) {
    const rows = await this.databaseService.query<CommentRow>(
      `
        SELECT
          c.id,
          c.post_id,
          c.user_id,
          c.body,
          c.created_at,
          u.nickname  AS user_nickname,
          u.avatar_url AS user_avatar_url,
          (p.author_id IS NOT NULL AND c.user_id = p.author_id) AS is_author
        FROM post_comments c
        JOIN discover_posts p ON p.id = c.post_id
        LEFT JOIN users u ON u.id = c.user_id
        WHERE c.post_id = $1
        ORDER BY is_author DESC, c.created_at DESC
        LIMIT 200
      `,
      [postId],
    );

    return rows.map((r) => ({
      id: r.id,
      postId: r.post_id,
      userId: r.user_id,
      body: r.body,
      createdAt: r.created_at,
      userNickname: publicDisplayName(r.user_nickname),
      userPhone: null,
      userAvatarUrl: r.user_avatar_url,
      isAuthor: !!r.is_author,
    }));
  }

  @Post('posts/:id/comments')
  async createComment(
    @CurrentUser() currentUser: AuthUser,
    @Param('id', new ParseUUIDPipe()) postId: string,
    @Body() body: { body?: string },
  ) {
    const text = body.body?.trim();
    if (!text) {
      throw new BadRequestException('评论内容不能为空');
    }
    if (text.length > MAX_COMMENT_LEN) {
      throw new BadRequestException(`评论最长 ${MAX_COMMENT_LEN} 字`);
    }

    const exists = await this.databaseService.query<{ id: string }>(
      `SELECT id FROM discover_posts WHERE id = $1 LIMIT 1`,
      [postId],
    );
    if (!exists[0]) throw new NotFoundException('帖子不存在');

    const inserted = await this.databaseService.query<{
      id: string;
      created_at: string;
    }>(
      `
        INSERT INTO post_comments (post_id, user_id, body)
        VALUES ($1, $2, $3)
        RETURNING id, created_at
      `,
      [postId, currentUser.id, text],
    );

    return {
      id: inserted[0].id,
      createdAt: inserted[0].created_at,
      message: '已发送',
    };
  }

  /**
   * 删除评论：评论作者本人可删；帖子作者可删任何评论。
   */
  @Delete('comments/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteComment(
    @CurrentUser() currentUser: AuthUser,
    @Param('id', new ParseUUIDPipe()) commentId: string,
  ): Promise<void> {
    const rows = await this.databaseService.query<{
      id: string;
      user_id: string | null;
      post_author_id: string | null;
    }>(
      `
        SELECT c.id, c.user_id, p.author_id AS post_author_id
        FROM post_comments c
        JOIN discover_posts p ON p.id = c.post_id
        WHERE c.id = $1
        LIMIT 1
      `,
      [commentId],
    );
    const row = rows[0];
    if (!row) throw new NotFoundException('评论不存在');

    const isCommentOwner = row.user_id === currentUser.id;
    const isPostAuthor = row.post_author_id === currentUser.id;
    if (!isCommentOwner && !isPostAuthor) {
      throw new ForbiddenException('只能删除自己的评论');
    }

    await this.databaseService.query(
      `DELETE FROM post_comments WHERE id = $1`,
      [commentId],
    );
  }
}
