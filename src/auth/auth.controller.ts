import {
  Body,
  Controller,
  Get,
  Header,
  Post,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { I18N_KEYS } from 'src/i18n/i18n.keys';
import { I18nService } from 'src/i18n/i18n.service';
import { AuthDto } from './dto/login-auth.dto';
import { AuthSessionResponseDto } from './dto/auth-response.dto';
import { RefreshTokenGuard } from './guards/refreshToken.guard';
import { Public } from './decorators/isPublic.decorator';
import { AuthService } from './auth.service';
import {
  ApiAutoResponse,
  ApiOperationSummary,
} from 'src/swagger/decorators/response.decorators';
import { clearAuthCookies, setAuthCookies } from './auth-cookie.config';
import { toSafeAuthUser } from './auth-user.util';
import { CurrentUser } from './decorators/user.decorator';
import { CurrentUserId } from './decorators/user-id.decorator';
import { RefreshToken } from './decorators/refresh-token.decorator';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(
    private authService: AuthService,
    private readonly i18nService: I18nService
  ) {}

  @Public()
  @ApiOperationSummary(
    'Sign in',
    'Public endpoint used to issue access tokens.'
  )
  @Header('Cache-Control', 'private, no-store')
  @ApiAutoResponse({
    type: AuthSessionResponseDto,
    errorStatuses: [400, 401, 500],
  })
  @Post('signin')
  async signin(
    @Body() data: AuthDto,
    @Res({ passthrough: true }) response: Response
  ) {
    const authResult = await this.authService.signIn(data);

    setAuthCookies(response, authResult.tokens);

    return { user: toSafeAuthUser(authResult.user) };
  }

  @Public()
  @UseGuards(RefreshTokenGuard)
  @ApiBearerAuth()
  @ApiOperationSummary(
    'Refresh tokens',
    'Requires a valid refresh token guard context.'
  )
  @Header('Cache-Control', 'private, no-store')
  @ApiAutoResponse({
    type: AuthSessionResponseDto,
    errorStatuses: [401, 500],
  })
  @Get('refresh')
  async refreshTokens(
    @CurrentUserId() userId: string | undefined,
    @RefreshToken() refreshToken: string | undefined,
    @Res({ passthrough: true }) response: Response
  ) {
    if (userId && refreshToken) {
      const authResult = await this.authService.refreshTokens(
        userId,
        refreshToken
      );

      setAuthCookies(response, authResult.tokens);

      return { user: toSafeAuthUser(authResult.user) };
    } else {
      throw new UnauthorizedException(
        this.i18nService.t(
          I18N_KEYS.errors.auth.refresh_token_or_user_id_missing
        )
      );
    }
  }

  @ApiBearerAuth()
  @ApiOperationSummary(
    'Current session',
    'Returns the authenticated user for the current session.'
  )
  @Header('Cache-Control', 'private, no-store')
  @ApiAutoResponse({
    type: AuthSessionResponseDto,
    errorStatuses: [401, 500],
  })
  @Get('me')
  me(@CurrentUser() authUser: Express.User | undefined) {
    if (!authUser) {
      throw new UnauthorizedException();
    }

    return { user: toSafeAuthUser(authUser) };
  }

  @ApiBearerAuth()
  @ApiOperationSummary('Logout', 'Requires an authenticated user.')
  @Header('Cache-Control', 'private, no-store')
  @ApiAutoResponse({
    errorStatuses: [401, 500],
  })
  @Get('logout')
  async logout(
    @CurrentUserId() userId: string | undefined,
    @Res({ passthrough: true }) response: Response
  ) {
    if (userId) {
      await this.authService.logout(userId);
    }

    clearAuthCookies(response);
  }
}
