import {
  BadRequestException,
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthUser } from '../common/decorators/current-user.decorator';

@Controller('api/users/:id/follow')
export class FollowsController {
  constructor(private readonly databaseService: DatabaseService) {}

  @Post()
  @HttpCode(HttpStatus.NO_CONTENT)
  async followUser(
    @CurrentUser() currentUser: AuthUser,
    @Param('id', new ParseUUIDPipe()) targetId: string,
  ): Promise<void> {
    if (targetId === currentUser.id) {
      throw new BadRequestException('不能关注自己');
    }
    const exists = await this.databaseService.query<{ id: string }>(
      `SELECT id FROM users WHERE id = $1 LIMIT 1`,
      [targetId],
    );
    if (!exists[0]) throw new NotFoundException('用户不存在');

    const inserted = await this.databaseService.query<{ follower_id: string }>(
      `
        INSERT INTO follows (follower_id, following_id)
        VALUES ($1, $2)
        ON CONFLICT (follower_id, following_id) DO NOTHING
        RETURNING follower_id
      `,
      [currentUser.id, targetId],
    );
    if (inserted.length > 0) {
      await this.databaseService.query(
        `UPDATE users SET following_count = following_count + 1 WHERE id = $1`,
        [currentUser.id],
      );
      await this.databaseService.query(
        `UPDATE users SET followers_count = followers_count + 1 WHERE id = $1`,
        [targetId],
      );
    }
  }

  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  async unfollowUser(
    @CurrentUser() currentUser: AuthUser,
    @Param('id', new ParseUUIDPipe()) targetId: string,
  ): Promise<void> {
    const deleted = await this.databaseService.query<{ follower_id: string }>(
      `
        DELETE FROM follows
        WHERE follower_id = $1 AND following_id = $2
        RETURNING follower_id
      `,
      [currentUser.id, targetId],
    );
    if (deleted.length > 0) {
      await this.databaseService.query(
        `UPDATE users SET following_count = GREATEST(following_count - 1, 0) WHERE id = $1`,
        [currentUser.id],
      );
      await this.databaseService.query(
        `UPDATE users SET followers_count = GREATEST(followers_count - 1, 0) WHERE id = $1`,
        [targetId],
      );
    }
  }
}
