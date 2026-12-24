import {
  HttpException,
  HttpStatus,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { RecordStatus } from '@prisma/client';
import * as argon2 from 'argon2';
import { I18N_KEYS } from 'src/i18n/i18n.keys';
import { I18nService } from 'src/i18n/i18n.service';
import { UsersService } from 'src/users/users.service';
import { AuthDto } from './dto/login-auth.dto';
import { ACCESS_TOKEN_TTL, REFRESH_TOKEN_TTL } from './auth-cookie.config';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private configService: ConfigService,
    private readonly i18nService: I18nService
  ) {}

  async signIn(data: AuthDto): Promise<any> {
    const user = await this.findUserForSignIn(data.email);
    const passwordValid = user
      ? await argon2.verify(user.password, data.password)
      : false;

    if (!user || !passwordValid || user.status === RecordStatus.INACTIVE) {
      throw new UnauthorizedException(
        this.i18nService.t(I18N_KEYS.errors.auth.invalid_credentials)
      );
    }

    const tokens = await this.getTokens(user.id, user.email);
    await this.updateRefreshToken(user.id, tokens.refreshToken);

    return { tokens, user };
  }

  private async findUserForSignIn(email: string) {
    try {
      return await this.usersService.findOneByEmail(email);
    } catch (error) {
      if (
        error instanceof HttpException &&
        error.getStatus() === HttpStatus.NOT_FOUND
      ) {
        return null;
      }

      throw error;
    }
  }

  async logout(userId: string) {
    return this.usersService.update(userId, { refreshToken: '' });
  }

  async hashData(data: string) {
    return await argon2.hash(data);
  }

  async updateRefreshToken(userId: string, refreshToken: string) {
    const hashedRefreshToken = await this.hashData(refreshToken);
    await this.usersService.update(userId, {
      refreshToken: hashedRefreshToken,
    });
  }

  async getTokens(userId: string, email: string) {
    // TODO - discuss what data we need in tokens
    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(
        {
          sub: userId,
          email,
        },
        {
          secret: this.configService.get<string>('JWT_ACCESS_SECRET'),
          expiresIn: ACCESS_TOKEN_TTL,
        }
      ),
      this.jwtService.signAsync(
        {
          sub: userId,
          email,
        },
        {
          secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
          expiresIn: REFRESH_TOKEN_TTL,
        }
      ),
    ]);

    return {
      accessToken,
      refreshToken,
    };
  }
  async refreshTokens(id: string, refreshToken: string) {
    const user = await this.usersService.findOne(id);
    if (!user || !user.refreshToken) {
      throw new HttpException(
        this.i18nService.t(I18N_KEYS.errors.auth.refresh_token_missing),
        HttpStatus.PRECONDITION_FAILED
      );
    }
    const refreshTokenMatches = await argon2.verify(
      user.refreshToken,
      refreshToken
    );

    if (!refreshTokenMatches) {
      throw new HttpException(
        this.i18nService.t(I18N_KEYS.errors.auth.refresh_token_mismatch),
        HttpStatus.PRECONDITION_FAILED
      );
    }
    const tokens = await this.getTokens(user.id, user.email);
    await this.updateRefreshToken(user.id, tokens.refreshToken);
    return { tokens, user };
  }
}
