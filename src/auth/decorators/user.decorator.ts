import { createParamDecorator, ExecutionContext } from '@nestjs/common';

type RequestWithUser = {
  user?: Express.User;
};

export function getCurrentUser(request: RequestWithUser) {
  return request.user;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<RequestWithUser>();
    return getCurrentUser(request);
  }
);

export const GetUser = CurrentUser;
