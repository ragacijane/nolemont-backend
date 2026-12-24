import { UnauthorizedException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { I18nService } from 'src/i18n/i18n.service';
import {
  ACCESS_TOKEN_COOKIE_NAME,
  REFRESH_TOKEN_COOKIE_NAME,
} from './auth-cookie.config';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

const mockAuthService = {
  signIn: jest.fn(),
  logout: jest.fn(),
  hashData: jest.fn(),
  updateRefreshToken: jest.fn(),
  getTokens: jest.fn(),
  refreshTokens: jest.fn(),
};

describe('AuthController', () => {
  let testAuthController: AuthController;
  let response: { cookie: jest.Mock; clearCookie: jest.Mock };

  beforeEach(async () => {
    response = {
      cookie: jest.fn(),
      clearCookie: jest.fn(),
    };

    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthController,
        {
          provide: AuthService,
          useValue: mockAuthService,
        },
        I18nService,
      ],
    }).compile();

    testAuthController = module.get<AuthController>(AuthController);
  });

  it('should be defined', () => {
    expect(testAuthController).toBeDefined();
  });

  describe('signin', () => {
    it('should sign in a user, set both auth cookies and return a safe user payload', async () => {
      const authDto = { email: 'test@test.com', password: 'testpass' };
      const expectedResponse = {
        tokens: {
          accessToken: 'access-token',
          refreshToken: 'refresh-token',
        },
        user: {
          id: '11111111-1111-1111-1111-111111111111',
          email: 'test@test.com',
          password: 'hashed-password',
          refreshToken: 'hashed-refresh-token',
        },
      };

      mockAuthService.signIn.mockResolvedValue(expectedResponse);

      expect(await testAuthController.signin(authDto, response as any)).toEqual(
        {
          user: {
            id: '11111111-1111-1111-1111-111111111111',
            email: 'test@test.com',
          },
        }
      );

      expect(response.cookie).toHaveBeenCalledTimes(2);
      expect(response.cookie).toHaveBeenCalledWith(
        ACCESS_TOKEN_COOKIE_NAME,
        'access-token',
        expect.any(Object)
      );
      expect(response.cookie).toHaveBeenCalledWith(
        REFRESH_TOKEN_COOKIE_NAME,
        'refresh-token',
        expect.any(Object)
      );
    });
  });

  describe('refreshTokens', () => {
    it('should refresh tokens, set both auth cookies and return a safe user payload', async () => {
      const expectedResponse = {
        tokens: {
          accessToken: 'new_access_token',
          refreshToken: 'new_refresh_token',
        },
        user: {
          id: '11111111-1111-1111-1111-111111111111',
          email: 'test@test.com',
          password: 'hashed-password',
          refreshToken: 'hashed-refresh-token',
        },
      };

      mockAuthService.refreshTokens.mockResolvedValue(expectedResponse);

      expect(
        await testAuthController.refreshTokens(
          '11111111-1111-1111-1111-111111111111',
          'some_valid_refresh_token',
          response as any
        )
      ).toEqual({
        user: {
          id: '11111111-1111-1111-1111-111111111111',
          email: 'test@test.com',
        },
      });

      expect(response.cookie).toHaveBeenCalledTimes(2);
    });

    it('should throw unauthorized when user ID or refresh token is missing', async () => {
      await expect(
        testAuthController.refreshTokens(undefined, undefined, response as any)
      ).rejects.toThrow(
        new UnauthorizedException('Prijava je istekla. Prijavite se ponovo.')
      );
    });
  });

  describe('me', () => {
    it('should return a safe current-user payload', () => {
      const authUser = {
        id: '11111111-1111-1111-1111-111111111111',
        email: 'test@test.com',
        password: 'hashed-password',
        refreshToken: 'hashed-refresh-token',
      };

      expect(testAuthController.me(authUser as Express.User)).toEqual({
        user: {
          id: '11111111-1111-1111-1111-111111111111',
          email: 'test@test.com',
        },
      });
    });

    it('should throw unauthorized when current user is missing', () => {
      expect(() => testAuthController.me(undefined)).toThrow(
        UnauthorizedException
      );
    });
  });

  describe('logout', () => {
    it('should logout a user and clear both auth cookies', async () => {
      const userId = '11111111-1111-1111-1111-111111111111';
      mockAuthService.logout.mockResolvedValue(userId);

      expect(
        await testAuthController.logout(userId, response as any)
      ).toBeUndefined();
      expect(mockAuthService.logout).toHaveBeenCalledWith(userId);
      expect(response.clearCookie).toHaveBeenCalledTimes(2);
      expect(response.clearCookie).toHaveBeenCalledWith(
        ACCESS_TOKEN_COOKIE_NAME,
        expect.any(Object)
      );
      expect(response.clearCookie).toHaveBeenCalledWith(
        REFRESH_TOKEN_COOKIE_NAME,
        expect.any(Object)
      );
    });

    it('should still clear cookies if user is not provided', async () => {
      await testAuthController.logout(undefined, response as any);
      expect(mockAuthService.logout).not.toHaveBeenCalled();
      expect(response.clearCookie).toHaveBeenCalledTimes(2);
    });
  });
});
