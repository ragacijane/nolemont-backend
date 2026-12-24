import {
  ACCESS_TOKEN_TTL_MS,
  getAccessTokenCookieOptions,
  getExpiredAuthCookieOptions,
  getRefreshTokenCookieOptions,
  REFRESH_TOKEN_TTL_MS,
} from './auth-cookie.config';

describe('auth cookie config', () => {
  const originalNodeEnv = process.env.NODE_ENV;
  const originalAppEnvironment = process.env.APP_ENVIRONMENT;
  const originalCookieDomain = process.env.COOKIE_DOMAIN;
  const originalCookieSecure = process.env.COOKIE_SECURE;

  beforeEach(() => {
    delete process.env.COOKIE_SECURE;
  });

  afterEach(() => {
    if (originalNodeEnv === undefined) {
      delete process.env.NODE_ENV;
    } else {
      process.env.NODE_ENV = originalNodeEnv;
    }

    if (originalAppEnvironment === undefined) {
      delete process.env.APP_ENVIRONMENT;
    } else {
      process.env.APP_ENVIRONMENT = originalAppEnvironment;
    }

    if (originalCookieDomain === undefined) {
      delete process.env.COOKIE_DOMAIN;
    } else {
      process.env.COOKIE_DOMAIN = originalCookieDomain;
    }

    if (originalCookieSecure === undefined) {
      delete process.env.COOKIE_SECURE;
    } else {
      process.env.COOKIE_SECURE = originalCookieSecure;
    }
  });

  it('should create development cookie options without secure flag', () => {
    process.env.NODE_ENV = 'development';
    delete process.env.APP_ENVIRONMENT;
    delete process.env.COOKIE_DOMAIN;

    expect(getAccessTokenCookieOptions()).toEqual({
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      secure: false,
      maxAge: ACCESS_TOKEN_TTL_MS,
    });

    expect(getRefreshTokenCookieOptions()).toEqual({
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      secure: false,
      maxAge: REFRESH_TOKEN_TTL_MS,
    });
  });

  it('should create production cookie options with secure flag and domain', () => {
    process.env.NODE_ENV = 'production';
    process.env.COOKIE_DOMAIN = '.example.com';

    expect(getAccessTokenCookieOptions()).toEqual({
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      secure: true,
      domain: '.example.com',
      maxAge: ACCESS_TOKEN_TTL_MS,
    });
  });

  it('should create expired cookie options without domain when it is absent', () => {
    process.env.NODE_ENV = 'development';
    delete process.env.COOKIE_DOMAIN;

    expect(getExpiredAuthCookieOptions()).toEqual({
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      secure: false,
      expires: new Date(0),
    });
  });

  it('should let COOKIE_SECURE override the environment', () => {
    process.env.NODE_ENV = 'production';
    process.env.COOKIE_SECURE = 'false';
    expect(getAccessTokenCookieOptions().secure).toBe(false);

    process.env.NODE_ENV = 'development';
    process.env.COOKIE_SECURE = 'true';
    expect(getAccessTokenCookieOptions().secure).toBe(true);
  });

  it('should treat APP_ENVIRONMENT=production as secure', () => {
    process.env.NODE_ENV = 'development';
    process.env.APP_ENVIRONMENT = 'production';

    expect(getRefreshTokenCookieOptions()).toEqual({
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      secure: true,
      maxAge: REFRESH_TOKEN_TTL_MS,
    });
  });
});
