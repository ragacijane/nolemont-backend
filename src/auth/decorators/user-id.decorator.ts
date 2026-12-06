import { createParamDecorator, ExecutionContext } from '@nestjs/common';

type RequestWithUser = {
  user?: Express.User;
};

export function getCurrentUserId(request: RequestWithUser) {
  const user = request.user;

  if (typeof user?.id === 'string' && user.id.trim()) {
    return user.id;
  }

  if (typeof user?.sub === 'string' && user.sub.trim()) {
    return user.sub;
  }

  return undefined;
}

export const CurrentUserId = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<RequestWithUser>();
    return getCurrentUserId(request);
  }
);

export const GetUserId = CurrentUserId;
