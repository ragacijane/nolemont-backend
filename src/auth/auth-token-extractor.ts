import { Request } from 'express';
import {
  ACCESS_TOKEN_COOKIE_NAME,
  REFRESH_TOKEN_COOKIE_NAME,
} from './auth-cookie.config';

type HeaderValue = string | string[] | undefined;
type RequestWithCookies = Pick<Request, 'headers'> & {
  cookies?: Record<string, string | undefined>;
};

function extractBearerTokenFromAuthorizationHeader(
  authorizationHeader: HeaderValue
) {
  const headerValues = Array.isArray(authorizationHeader)
    ? authorizationHeader
    : authorizationHeader
      ? [authorizationHeader]
      : [];

  for (const headerValue of headerValues) {
    const [scheme, token] = headerValue.split(' ');

    if (scheme?.toLowerCase() === 'bearer' && token) {
      return token.trim();
    }
  }

  return '';
}

function extractTokenFromRequestCookie(
  request: RequestWithCookies,
  cookieName: string
) {
  return request.cookies?.[cookieName]?.trim() || '';
}

export function extractAccessTokenFromRequest(request: RequestWithCookies) {
  return (
    extractTokenFromRequestCookie(request, ACCESS_TOKEN_COOKIE_NAME) ||
    extractBearerTokenFromAuthorizationHeader(request.headers.authorization)
  );
}

export function extractRefreshTokenFromRequest(request: RequestWithCookies) {
  return (
    extractTokenFromRequestCookie(request, REFRESH_TOKEN_COOKIE_NAME) ||
    extractBearerTokenFromAuthorizationHeader(request.headers.authorization)
  );
}
