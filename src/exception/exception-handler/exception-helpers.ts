import { ArgumentsHost, HttpException, HttpStatus } from '@nestjs/common';
import { STATUS_CODES } from 'http';
import { Request, Response } from 'express';
import { ErrorResponse } from '../exception-response/error-response';
import { internalServerError } from '../exception-response/internal-server-error';
import { I18N_KEYS } from 'src/i18n/i18n.keys';
import { translate } from 'src/i18n/i18n.util';

const FALLBACK_EXCEPTION_MESSAGES: Record<number, string> = {
  [HttpStatus.BAD_REQUEST]: translate(I18N_KEYS.errors.http.bad_request),
  [HttpStatus.UNAUTHORIZED]: translate(I18N_KEYS.errors.http.unauthorized),
  [HttpStatus.FORBIDDEN]: translate(I18N_KEYS.errors.http.forbidden),
  [HttpStatus.NOT_FOUND]: translate(I18N_KEYS.errors.http.not_found),
  [HttpStatus.CONFLICT]: translate(I18N_KEYS.errors.http.conflict),
  [HttpStatus.PAYLOAD_TOO_LARGE]: translate(
    I18N_KEYS.errors.http.payload_too_large
  ),
  [HttpStatus.INTERNAL_SERVER_ERROR]: translate(
    I18N_KEYS.errors.http.internal_server_error
  ),
};

/** English messages of the framework that would otherwise reach the user. */
const FRAMEWORK_MESSAGES = [
  /^Validation failed/,
  /^Cannot [A-Z]+ \//,
  /^File too large/,
  /^Forbidden resource/,
  /^Unexpected (token|end|field)/,
  /^(Expected|Unterminated|Bad) .*/,
];

export function extractRequestAndResponse(host: ArgumentsHost): {
  req: Request;
  res: Response;
} {
  const ctx = host.switchToHttp();
  return {
    res: ctx.getResponse<Response>(),
    req: ctx.getRequest<Request>(),
  };
}

export function generateStandardLoggingParams(req: Request): {
  requestParams: any;
  requestQuery: any;
  requestUrl: string;
  requestBaseUrl: string;
  requestBody: any;
  requestPath: string;
  requestMethod: string;
} {
  const reqBodyClone = maskSensitiveData(req.body);

  return {
    requestParams: req.params,
    requestQuery: req.query,
    requestBody: reqBodyClone,
    requestPath: req.path,
    requestUrl: req.url,
    requestBaseUrl: req.baseUrl,
    requestMethod: req.method,
  };
}

export function normalizeHttpException(
  exception: HttpException
): ErrorResponse {
  const statusCode = exception.getStatus();
  const fallbackMessage =
    FALLBACK_EXCEPTION_MESSAGES[statusCode] ??
    FALLBACK_EXCEPTION_MESSAGES[HttpStatus.INTERNAL_SERVER_ERROR];
  const response = exception.getResponse();
  const errors = extractExceptionErrors(response, fallbackMessage);

  return {
    statusCode,
    message: fallbackMessage,
    errors,
  };
}

export function getFallbackExceptionMessage(statusCode: number): string {
  return (
    FALLBACK_EXCEPTION_MESSAGES[statusCode] ??
    FALLBACK_EXCEPTION_MESSAGES[HttpStatus.INTERNAL_SERVER_ERROR]
  );
}

export function getInternalServerErrorResponse(): ErrorResponse {
  return internalServerError;
}

function extractExceptionErrors(
  response: unknown,
  fallbackMessage: string
): string[] {
  if (typeof response === 'string') {
    return [response];
  }

  if (!response || typeof response !== 'object') {
    return [fallbackMessage];
  }

  const responseRecord = response as Record<string, unknown>;

  const responseErrors = Array.isArray(responseRecord.errors)
    ? responseRecord.errors.filter(isNonEmptyString)
    : [];
  if (responseErrors.length > 0) {
    return responseErrors;
  }

  if (Array.isArray(responseRecord.message)) {
    const messageErrors = responseRecord.message.filter(isNonEmptyString);
    if (messageErrors.length > 0) {
      return messageErrors;
    }
  }

  if (
    typeof responseRecord.message === 'string' &&
    responseRecord.message.trim().length > 0 &&
    responseRecord.message !== fallbackMessage &&
    !isFrameworkMessage(responseRecord.message)
  ) {
    return [responseRecord.message];
  }

  return [fallbackMessage];
}

function isFrameworkMessage(message: string): boolean {
  return (
    FRAMEWORK_MESSAGES.some(pattern => pattern.test(message)) ||
    Object.values(STATUS_CODES).includes(message)
  );
}

function maskSensitiveData(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(item => maskSensitiveData(item));
  }

  if (value && typeof value === 'object') {
    return Object.entries(value).reduce<Record<string, unknown>>(
      (maskedValue, [key, nestedValue]) => {
        maskedValue[key] =
          key.toLowerCase() === 'password'
            ? '*****'
            : maskSensitiveData(nestedValue);
        return maskedValue;
      },
      {}
    );
  }

  return value;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}
