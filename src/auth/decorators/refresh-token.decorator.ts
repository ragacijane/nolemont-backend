import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { extractRefreshTokenFromRequest } from '../auth-token-extractor';

type RequestWithAuthContext = {
  user?: Express.User;
  headers: Record<string, string | string[] | undefined>;
  cookies?: Record<string, string | undefined>;
};

export function getRefreshToken(request: RequestWithAuthContext) {
  if (
    typeof request.user?.refreshToken === 'string' &&
    request.user.refreshToken.trim()
  ) {
    return request.user.refreshToken;
  }

  const refreshToken = extractRefreshTokenFromRequest(request);

  return refreshToken || undefined;
}

export const RefreshToken = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<RequestWithAuthContext>();
    return getRefreshToken(request);
  }
);
