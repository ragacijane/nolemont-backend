import {
  extractAccessTokenFromRequest,
  extractRefreshTokenFromRequest,
} from './auth-token-extractor';

describe('auth token extractor', () => {
  it('should prefer cookie over authorization header', () => {
    const request = {
      cookies: {
        access_token: 'cookie-access-token',
        refresh_token: 'cookie-refresh-token',
      },
      headers: {
        authorization: 'Bearer header-token',
      },
    } as any;

    expect(extractAccessTokenFromRequest(request)).toBe('cookie-access-token');
    expect(extractRefreshTokenFromRequest(request)).toBe(
      'cookie-refresh-token'
    );
  });

  it('should fall back to bearer authorization header', () => {
    const request = {
      cookies: {},
      headers: {
        authorization: 'Bearer header-token',
      },
    } as any;

    expect(extractAccessTokenFromRequest(request)).toBe('header-token');
    expect(extractRefreshTokenFromRequest(request)).toBe('header-token');
  });

  it('should handle authorization header arrays', () => {
    const request = {
      cookies: {},
      headers: {
        authorization: ['Basic ignored', 'Bearer array-token'],
      },
    } as any;

    expect(extractAccessTokenFromRequest(request)).toBe('array-token');
  });

  it('should return empty string when no token exists', () => {
    const request = {
      cookies: {},
      headers: {},
    } as any;

    expect(extractAccessTokenFromRequest(request)).toBe('');
    expect(extractRefreshTokenFromRequest(request)).toBe('');
  });
});
