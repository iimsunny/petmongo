import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Pool } from 'pg';

@Injectable()
export class DatabaseService implements OnModuleDestroy {
  private readonly pool: Pool;

  constructor(private readonly configService: ConfigService) {
    const connectionString =
      this.configService.get<string>('DATABASE_URL') ||
      'postgres://petmongo:petmongo_pwd@localhost:5432/petmongo';

    const sanitized = connectionString.replace(/:\/\/([^:]+):[^@]*@/, '://$1:****@');
    console.log('[petmongo] DATABASE_URL =', sanitized);

    this.pool = new Pool({ connectionString });
  }

  async query<T = unknown>(text: string, params?: unknown[]): Promise<T[]> {
    const result = await this.pool.query<T>(text, params);
    return result.rows;
  }

  async onModuleDestroy() {
    await this.pool.end();
  }
}
