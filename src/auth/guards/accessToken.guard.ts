import { Reflector } from '@nestjs/core';
import {
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { I18N_KEYS } from 'src/i18n/i18n.keys';
import { I18nService } from 'src/i18n/i18n.service';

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

    const isPublic = this.reflector.getAllAndOverride('isPublic', [
      context.getHandler(),
      context.getClass(),
    ]);

    // An invalid or expired cookie must not block sign-in and token refresh.
    if (isPublic) {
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
