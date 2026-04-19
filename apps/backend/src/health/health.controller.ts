import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { Public } from '../common/decorators/public.decorator';
import { SkipThrottle } from '@nestjs/throttler';

@Controller('api/health')
@Public()
@SkipThrottle()
export class HealthController {
  constructor(private readonly db: DatabaseService) {}

  @Get()
  getHealth() {
    return {
      ok: true,
      service: 'petmongo-backend',
      uptimeSec: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    };
  }

  @Get('db')
  async getDbHealth() {
    try {
      await this.db.query('SELECT 1');
      return { ok: true };
    } catch (err) {
      throw new ServiceUnavailableException({
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }
}
