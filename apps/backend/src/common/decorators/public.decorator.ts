import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/** 标记该路由或控制器为公开（不需要 JWT）。 */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
