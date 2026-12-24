import { applyDecorators } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { I18N_KEYS } from 'src/i18n/i18n.keys';
import { i18nValidationMessage } from 'src/i18n/i18n.validation';

const TrimmedString = () =>
  applyDecorators(
    Transform(({ value }) =>
      typeof value === 'string' ? value.trim() : value
    ),
    IsString({
      message: i18nValidationMessage(I18N_KEYS.validation.common.is_string),
    })
  );

/** Trimmed string that must not be empty. */
export const RequiredText = () =>
  applyDecorators(
    TrimmedString(),
    IsNotEmpty({
      message: i18nValidationMessage(I18N_KEYS.validation.common.is_not_empty),
    })
  );

/** Trimmed string that may be missing, `null` or empty. */
export const OptionalText = () =>
  applyDecorators(IsOptional(), TrimmedString());
