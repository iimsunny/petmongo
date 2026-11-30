import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Pool, type QueryResultRow } from 'pg';

@Injectable()
export class DatabaseService implements OnModuleDestroy {
  private readonly pool: Pool;
  private readonly logger = new Logger(DatabaseService.name);

  constructor(private readonly configService: ConfigService) {
    const configuredUrl = this.configService.get<string>('DATABASE_URL');
    if (
      this.configService.get<string>('NODE_ENV') === 'production' &&
      (!configuredUrl || new URL(configuredUrl).password === 'petmongo_pwd')
    ) {
      throw new Error('生产环境必须设置独立的 DATABASE_URL');
    }
    const connectionString =
      configuredUrl ||
      'postgres://petmongo:petmongo_pwd@localhost:5432/petmongo';

    const sanitized = connectionString.replace(
      /:\/\/([^:]+):[^@]*@/,
      '://$1:****@',
    );
    this.logger.log(`connecting to ${sanitized}`);

    this.pool = new Pool({ connectionString });

    this.pool.on('error', (err) => {
      this.logger.error(`PG pool error: ${err.message}`, err.stack);
    });
  }

  async query<T extends QueryResultRow = QueryResultRow>(
    text: string,
    params?: unknown[],
  ): Promise<T[]> {
    const result = await this.pool.query<T>(text, params);
    return result.rows;
  }

  async onModuleDestroy() {
    await this.pool.end();
  }
}
