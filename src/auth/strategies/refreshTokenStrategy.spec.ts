import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { RefreshTokenStrategy } from './refreshToken.strategy';

describe('RefreshTokenStrategy', () => {
  let testStrategy: RefreshTokenStrategy;
  let mockConfigService: any;

  beforeEach(async () => {
    mockConfigService = {
      get: jest.fn().mockReturnValue('mocked-secret'),
      getOrThrow: jest.fn().mockReturnValue('mocked-secret'),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RefreshTokenStrategy,
        { provide: ConfigService, useValue: mockConfigService },
      ],
    }).compile();

    testStrategy = module.get<RefreshTokenStrategy>(RefreshTokenStrategy);
  });

  it('should be defined', () => {
    expect(testStrategy).toBeDefined();
  });

  it('should use correct JWT secret', () => {
    expect(mockConfigService.getOrThrow).toHaveBeenCalledWith(
      'JWT_REFRESH_SECRET'
    );
  });

  describe('validate', () => {
    it('should return payload and refreshToken from cookies first', () => {
      const mockRequest = {
        cookies: {
          refresh_token: 'cookie-refresh-token',
        },
        headers: {
          authorization: 'Bearer mocked-token',
        },
      };
      const mockPayload = { user: 'test' };

      const result = testStrategy.validate(mockRequest as any, mockPayload);

      expect(result).toEqual({
        ...mockPayload,
        refreshToken: 'cookie-refresh-token',
      });
    });

    it('should fall back to authorization header when cookie is missing', () => {
      const mockRequest = {
        cookies: {},
        headers: {
          authorization: 'Bearer mocked-token',
        },
      };
      const mockPayload = { user: 'test' };

      const result = testStrategy.validate(mockRequest as any, mockPayload);

      expect(result).toEqual({ ...mockPayload, refreshToken: 'mocked-token' });
    });
  });
});
