import { HttpStatus } from '@nestjs/common';
import { ErrorResponseDto } from 'src/dto/error-response.dto';
import { I18N_KEYS } from 'src/i18n/i18n.keys';
import { translate } from 'src/i18n/i18n.util';

export const RESPONSE_DESCRIPTIONS = {
  ok: translate(I18N_KEYS.common.response.ok),
  created: translate(I18N_KEYS.common.response.created),
  badRequest: translate(I18N_KEYS.errors.http.bad_request),
  unauthorized: translate(I18N_KEYS.errors.http.unauthorized),
  forbidden: translate(I18N_KEYS.errors.http.forbidden),
  notFound: translate(I18N_KEYS.errors.http.not_found),
  internalServerError: translate(I18N_KEYS.errors.http.internal_server_error),
} as const;

export const ERROR_RESPONSE_EXAMPLES: Record<
  number,
  { description: string; value: ErrorResponseDto }
> = {
  [HttpStatus.BAD_REQUEST]: {
    description: RESPONSE_DESCRIPTIONS.badRequest,
    value: {
      statusCode: HttpStatus.BAD_REQUEST,
      message: RESPONSE_DESCRIPTIONS.badRequest,
      errors: [translate(I18N_KEYS.errors.validation.failed)],
    },
  },
  [HttpStatus.UNAUTHORIZED]: {
    description: RESPONSE_DESCRIPTIONS.unauthorized,
    value: {
      statusCode: HttpStatus.UNAUTHORIZED,
      message: RESPONSE_DESCRIPTIONS.unauthorized,
      errors: [translate(I18N_KEYS.errors.auth.credentials_missing)],
    },
  },
  [HttpStatus.FORBIDDEN]: {
    description: RESPONSE_DESCRIPTIONS.forbidden,
    value: {
      statusCode: HttpStatus.FORBIDDEN,
      message: RESPONSE_DESCRIPTIONS.forbidden,
      errors: [translate(I18N_KEYS.errors.auth.forbidden_resource)],
    },
  },
  [HttpStatus.NOT_FOUND]: {
    description: RESPONSE_DESCRIPTIONS.notFound,
    value: {
      statusCode: HttpStatus.NOT_FOUND,
      message: RESPONSE_DESCRIPTIONS.notFound,
      errors: [translate(I18N_KEYS.errors.http.not_found)],
    },
  },
  [HttpStatus.INTERNAL_SERVER_ERROR]: {
    description: RESPONSE_DESCRIPTIONS.internalServerError,
    value: {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: RESPONSE_DESCRIPTIONS.internalServerError,
      errors: [translate(I18N_KEYS.errors.server.unexpected)],
    },
  },
};
