import { NextFunction, Request, Response } from 'express';

function decodeCookieValue(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function parseCookieHeader(cookieHeader: string | undefined) {
  if (!cookieHeader) {
    return {};
  }

  return cookieHeader
    .split(';')
    .map(cookiePart => cookiePart.trim())
    .filter(Boolean)
    .reduce<Record<string, string>>((cookies, cookiePart) => {
      const separatorIndex = cookiePart.indexOf('=');

      if (separatorIndex < 0) {
        return cookies;
      }

      const cookieName = cookiePart.slice(0, separatorIndex).trim();
      const cookieValue = cookiePart.slice(separatorIndex + 1).trim();

      cookies[cookieName] = decodeCookieValue(cookieValue);
      return cookies;
    }, {});
}

export function authCookieParserMiddleware(
  request: Request,
  _response: Response,
  next: NextFunction
) {
  if (!request.cookies) {
    request.cookies = parseCookieHeader(request.headers.cookie);
  }

  next();
}
