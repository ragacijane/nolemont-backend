import { HttpStatus } from '@nestjs/common';
import { ErrorResponse } from './error-response';
import { I18N_KEYS } from 'src/i18n/i18n.keys';
import { translate } from 'src/i18n/i18n.util';

export const internalServerError: ErrorResponse = {
  statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
  message: translate(I18N_KEYS.errors.http.internal_server_error),
  errors: [translate(I18N_KEYS.errors.server.unexpected)],
};
