import { IsEmail, IsString } from 'class-validator';
import { I18N_KEYS } from 'src/i18n/i18n.keys';
import { i18nValidationMessage } from 'src/i18n/i18n.validation';

export class AuthDto {
  @IsEmail(
    {},
    { message: i18nValidationMessage(I18N_KEYS.validation.common.is_email) }
  )
  email!: string;

  @IsString({
    message: i18nValidationMessage(I18N_KEYS.validation.common.is_string),
  })
  password!: string;
}
