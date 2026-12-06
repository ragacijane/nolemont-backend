import { Reflector } from '@nestjs/core';
import {
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';
import { AuthGuard } from '@nestjs/passport';
import { I18N_KEYS } from 'src/i18n/i18n.keys';
import { I18nService } from 'src/i18n/i18n.service';
import { extractAccessTokenFromRequest } from '../auth-token-extractor';

@Injectable()
export class AccessTokenGuard extends AuthGuard('jwt') {
  constructor(
    private reflector: Reflector,
    private readonly i18nService: I18nService
  ) {
    super();
  }

  canActivate(context: ExecutionContext) {
    return super.canActivate(context);
  }

  handleRequest<TUser = Express.User | null>(
    err: unknown,
    user: TUser,
    _info: unknown,
    context: ExecutionContext
  ): TUser {
    if (user) {
      return user;
    }

    const request = context.switchToHttp().getRequest<Request>();
    const isPublic = this.reflector.getAllAndOverride('isPublic', [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic && !extractAccessTokenFromRequest(request)) {
      return null as TUser;
    }

    throw (
      err ||
      new UnauthorizedException(
        this.i18nService.t(I18N_KEYS.errors.auth.credentials_missing)
      )
    );
  }
}
