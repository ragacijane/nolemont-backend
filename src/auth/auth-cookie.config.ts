import { CookieOptions, Response } from 'express';
import { EnvironmentVariableKey } from 'src/enum/EnvironmentVariableKey';

export const ACCESS_TOKEN_COOKIE_NAME = 'access_token';
export const REFRESH_TOKEN_COOKIE_NAME = 'refresh_token';

export const ACCESS_TOKEN_TTL = '24h';
export const REFRESH_TOKEN_TTL = '7d';

export const ACCESS_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;
export const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

type AuthTokens = {
  accessToken: string;
  refreshToken: string;
};

function getCookieDomain() {
  return process.env[EnvironmentVariableKey.COOKIE_DOMAIN];
}

function isProductionEnvironment() {
  return (
    process.env.NODE_ENV === 'production' ||
    process.env[EnvironmentVariableKey.APP_ENVIRONMENT] === 'production'
  );
}

/**
 * Browsers drop Secure cookies on plain http, so a production server without
 * https needs COOKIE_SECURE=false.
 */
function shouldUseSecureCookies() {
  const value = process.env[EnvironmentVariableKey.COOKIE_SECURE];

  return value ? value.toLowerCase() === 'true' : isProductionEnvironment();
}

function getBaseAuthCookieOptions(): CookieOptions {
  const domain = getCookieDomain();

  return {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: shouldUseSecureCookies(),
    ...(domain ? { domain } : {}),
  };
}

export function getAccessTokenCookieOptions(): CookieOptions {
  return {
    ...getBaseAuthCookieOptions(),
    maxAge: ACCESS_TOKEN_TTL_MS,
  };
}

export function getRefreshTokenCookieOptions(): CookieOptions {
  return {
    ...getBaseAuthCookieOptions(),
    maxAge: REFRESH_TOKEN_TTL_MS,
  };
}

export function getExpiredAuthCookieOptions(): CookieOptions {
  return {
    ...getBaseAuthCookieOptions(),
    expires: new Date(0),
  };
}

export function setAuthCookies(response: Response, tokens: AuthTokens) {
  response.cookie(
    ACCESS_TOKEN_COOKIE_NAME,
    tokens.accessToken,
    getAccessTokenCookieOptions()
  );
  response.cookie(
    REFRESH_TOKEN_COOKIE_NAME,
    tokens.refreshToken,
    getRefreshTokenCookieOptions()
  );
}

export function clearAuthCookies(response: Response) {
  const expiredCookieOptions = getExpiredAuthCookieOptions();

  response.clearCookie(ACCESS_TOKEN_COOKIE_NAME, expiredCookieOptions);
  response.clearCookie(REFRESH_TOKEN_COOKIE_NAME, expiredCookieOptions);
}
