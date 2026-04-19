import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('Exception');

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let payload: unknown = { message: 'Internal server error' };

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      payload = exception.getResponse();
    } else if (
      exception &&
      typeof exception === 'object' &&
      'code' in exception
    ) {
      const pgErr = exception as {
        code?: string;
        detail?: string;
        message?: string;
      };
      this.logger.error(
        `DB error [${pgErr.code}] on ${req.method} ${req.url}: ${pgErr.message}`,
      );
      status = HttpStatus.INTERNAL_SERVER_ERROR;
      payload = { statusCode: status, message: '服务暂时不可用，请稍后再试' };
    } else if (exception instanceof Error) {
      this.logger.error(
        `Unhandled error on ${req.method} ${req.url}: ${exception.message}`,
        exception.stack,
      );
      payload = { statusCode: status, message: '服务暂时不可用，请稍后再试' };
    } else {
      this.logger.error(
        `Unknown error on ${req.method} ${req.url}: ${String(exception)}`,
      );
    }

    res
      .status(status)
      .json(
        typeof payload === 'object' && payload !== null
          ? { statusCode: status, ...payload }
          : { statusCode: status, message: payload },
      );
  }
}
