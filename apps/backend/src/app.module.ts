import { randomBytes } from 'node:crypto';
import { Module } from '@nestjs/common';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD, APP_FILTER } from '@nestjs/core';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { DatabaseModule } from './database/database.module';
import { CitiesController } from './cities/cities.controller';
import { CategoriesController } from './categories/categories.controller';
import { ResourcesController } from './resources/resources.controller';
import { DiscoverController } from './discover/discover.controller';
import { AuthController } from './auth/auth.controller';
import { UsersController } from './users/users.controller';
import { HealthController } from './health/health.controller';
import { MeController } from './me/me.controller';
import { FavoritesController } from './favorites/favorites.controller';
import { PostsController } from './posts/posts.controller';
import { CommentsController } from './comments/comments.controller';
import { FollowsController } from './follows/follows.controller';
import { UploadsModule } from './uploads/uploads.module';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';

@Module({
  imports: [
    ServeStaticModule.forRoot({
      rootPath: join(process.cwd(), 'public', 'media'),
      serveRoot: '/media',
      serveStaticOptions: {
        index: false,
      },
    }),
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60_000,
        limit: 120,
      },
    ]),
    JwtModule.registerAsync({
      global: true,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const secret = config.get<string>('JWT_SECRET')?.trim();
        if (
          config.get<string>('NODE_ENV') === 'production' &&
          (!secret ||
            secret.length < 32 ||
            secret === 'change-me-to-a-long-random-string')
        ) {
          throw new Error('生产环境必须设置至少 32 字符的随机 JWT_SECRET');
        }
        return {
          secret: secret || randomBytes(32).toString('hex'),
          signOptions: {
            expiresIn: (config.get<string>('JWT_EXPIRES_IN') ||
              '30d') as `${number}${'s' | 'm' | 'h' | 'd'}`,
          },
        };
      },
    }),
    DatabaseModule,
    UploadsModule,
  ],
  controllers: [
    AppController,
    HealthController,
    CitiesController,
    CategoriesController,
    ResourcesController,
    DiscoverController,
    AuthController,
    UsersController,
    MeController,
    FavoritesController,
    PostsController,
    CommentsController,
    FollowsController,
  ],
  providers: [
    AppService,
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
  ],
})
export class AppModule {}
