import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';

const BEARER = /^Bearer (\S+)$/;

/**
 * The token of an `Authorization: Bearer <token>` header, or '' when the header is missing or uses
 * another scheme. Only extracts it: the authorization aspect decides whether it is valid.
 */
export const AccessToken = createParamDecorator((_data: unknown, context: ExecutionContext) => {
  const header = context.switchToHttp().getRequest<Request>().headers.authorization;
  return BEARER.exec(header ?? '')?.[1] ?? '';
});
