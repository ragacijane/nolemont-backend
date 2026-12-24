import { Test } from '@nestjs/testing';
import { Reflector } from '@nestjs/core';
import { ExecutionContext } from '@nestjs/common';
import { I18nService } from 'src/i18n/i18n.service';
import { AccessTokenGuard } from './accessToken.guard';
import { UnauthorizedException } from '@nestjs/common';

describe('AccessTokenGuard', () => {
  let testAccessTokenGuard: AccessTokenGuard;
  let testReflector: Reflector;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        AccessTokenGuard,
        {
          provide: Reflector,
          useValue: { getAllAndOverride: jest.fn() },
        },
        I18nService,
      ],
    }).compile();

    testAccessTokenGuard = moduleRef.get<AccessTokenGuard>(AccessTokenGuard);
    testReflector = moduleRef.get<Reflector>(Reflector);
  });

  function createContext(request: Record<string, unknown>) {
    return {
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: jest.fn().mockReturnValue({
        getRequest: jest.fn().mockReturnValue(request),
      }),
    } as unknown as ExecutionContext;
  }

  it('should allow public route without token', () => {
    jest.spyOn(testReflector, 'getAllAndOverride').mockReturnValue(true);

    const context = createContext({
      cookies: {},
      headers: {},
    });

    expect(
      testAccessTokenGuard.handleRequest(
        undefined,
        undefined,
        undefined,
        context
      )
    ).toBeNull();
  });

  it('should attach user on public route when valid user exists', () => {
    jest.spyOn(testReflector, 'getAllAndOverride').mockReturnValue(true);

    const user = {
      sub: '11111111-1111-1111-1111-111111111111',
    } as Express.User;
    const context = createContext({
      cookies: {
        access_token: 'valid-token',
      },
      headers: {},
    });

    expect(
      testAccessTokenGuard.handleRequest(undefined, user, undefined, context)
    ).toBe(user);
  });

  it('should allow public route with an invalid token', () => {
    jest.spyOn(testReflector, 'getAllAndOverride').mockReturnValue(true);

    const context = createContext({
      cookies: { access_token: 'invalid-token' },
      headers: {},
    });

    expect(
      testAccessTokenGuard.handleRequest(undefined, false, undefined, context)
    ).toBeNull();
  });

  it('should throw unauthorized for protected route without token', () => {
    jest.spyOn(testReflector, 'getAllAndOverride').mockReturnValue(false);

    const context = createContext({
      cookies: {},
      headers: {},
    });

    expect(() =>
      testAccessTokenGuard.handleRequest(
        undefined,
        undefined,
        undefined,
        context
      )
    ).toThrow(UnauthorizedException);
  });
});
