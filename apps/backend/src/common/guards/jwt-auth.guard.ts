import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { AuthUser } from '../decorators/current-user.decorator';

type JwtPayload = {
  sub: string;
  phone?: string | null;
  email?: string | null;
};

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const req = context
      .switchToHttp()
      .getRequest<Request & { user?: AuthUser }>();
    const token = this.extractToken(req);

    // 公开接口：尝试解析 token，但失败/缺失都放行（用于读取登录态附加信息）
    if (isPublic) {
      if (token) {
        try {
          const payload = await this.jwtService.verifyAsync<JwtPayload>(token);
          req.user = {
            id: payload.sub,
            phone: payload.phone ?? null,
            email: payload.email ?? null,
          };
        } catch {
          // ignore
        }
      }
      return true;
    }

    if (!token) {
      throw new UnauthorizedException('未登录或令牌缺失');
    }

    try {
      const payload = await this.jwtService.verifyAsync<JwtPayload>(token);
      req.user = {
        id: payload.sub,
        phone: payload.phone ?? null,
        email: payload.email ?? null,
      };
      return true;
    } catch {
      throw new UnauthorizedException('令牌无效或已过期');
    }
  }

  private extractToken(req: Request): string | undefined {
    const header = req.headers['authorization'];
    if (!header) return undefined;
    const [scheme, token] = header.split(' ');
    if (scheme?.toLowerCase() !== 'bearer' || !token) return undefined;
    return token;
  }
}
