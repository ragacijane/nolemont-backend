import {
  BadRequestException,
  HttpStatus,
  ValidationError,
  ValidationPipe,
} from '@nestjs/common';
import { INestApplication } from '@nestjs/common/interfaces';
import { I18N_KEYS } from 'src/i18n/i18n.keys';
import { I18nService } from 'src/i18n/i18n.service';

export function createGlobalValidationPipe(app: INestApplication) {
  const i18nService = app.get(I18nService);

  return new ValidationPipe({
    transform: true,
    whitelist: true,
    exceptionFactory: (validationErrors: ValidationError[]) => {
      const errors = collectValidationErrors(validationErrors);

      return new BadRequestException({
        statusCode: HttpStatus.BAD_REQUEST,
        message: i18nService.t(I18N_KEYS.errors.http.bad_request),
        errors:
          errors.length > 0
            ? errors
            : [i18nService.t(I18N_KEYS.errors.validation.failed)],
      });
    },
  });
}

function collectValidationErrors(
  validationErrors: ValidationError[]
): string[] {
  return validationErrors.flatMap(validationError => {
    const currentErrors = validationError.constraints
      ? Object.values(validationError.constraints)
      : [];

    const nestedErrors = validationError.children
      ? collectValidationErrors(validationError.children)
      : [];

    return [...currentErrors, ...nestedErrors];
  });
}
