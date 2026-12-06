import { REFRESH_TOKEN_COOKIE_NAME } from '../auth-cookie.config';
import { getRefreshToken } from './refresh-token.decorator';

type DecoratorRequest = {
  user?: Express.User;
  headers: Record<string, string | string[] | undefined>;
  cookies?: Record<string, string | undefined>;
};

describe('RefreshToken', () => {
  it('should use the refresh token from request.user when available', () => {
    const result = getRefreshToken({
      user: { refreshToken: 'guard-refresh-token' },
      headers: {},
      cookies: {},
    });

    expect(result).toBe('guard-refresh-token');
  });

  it('should fall back to the refresh-token cookie', () => {
    const result = getRefreshToken({
      headers: {},
      cookies: {
        [REFRESH_TOKEN_COOKIE_NAME]: 'cookie-refresh-token',
      },
    } as DecoratorRequest);

    expect(result).toBe('cookie-refresh-token');
  });

  it('should fall back to the authorization header when the cookie is missing', () => {
    const result = getRefreshToken({
      headers: {
        authorization: 'Bearer header-refresh-token',
      },
      cookies: {},
    } as DecoratorRequest);

    expect(result).toBe('header-refresh-token');
  });

  it('should return undefined when the refresh token is missing', () => {
    const result = getRefreshToken({
      headers: {},
      cookies: {},
    } as DecoratorRequest);

    expect(result).toBeUndefined();
  });
});
