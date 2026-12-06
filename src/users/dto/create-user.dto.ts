import { ApiProperty } from '@nestjs/swagger';
import { I18N_KEYS } from 'src/i18n/i18n.keys';
import { i18nValidationMessage } from 'src/i18n/i18n.validation';
import { IsEmail, IsNotEmpty, IsOptional, IsUUID } from 'class-validator';

export class CreateUserDto {
  @ApiProperty()
  @IsNotEmpty({
    message: i18nValidationMessage(I18N_KEYS.validation.common.is_not_empty),
  })
  name!: string;

  @ApiProperty()
  @IsEmail(
    {},
    { message: i18nValidationMessage(I18N_KEYS.validation.common.is_email) }
  )
  email!: string;

  @ApiProperty()
  @IsNotEmpty({
    message: i18nValidationMessage(I18N_KEYS.validation.common.is_not_empty),
  })
  password!: string;

  @ApiProperty()
  @IsUUID(undefined, {
    message: i18nValidationMessage(I18N_KEYS.validation.common.is_uuid),
  })
  roleId!: string;

  @IsOptional()
  refreshToken = '';
}
