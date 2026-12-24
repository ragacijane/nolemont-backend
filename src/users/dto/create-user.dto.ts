import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { I18N_KEYS } from 'src/i18n/i18n.keys';
import { i18nValidationMessage } from 'src/i18n/i18n.validation';
import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsUUID,
} from 'class-validator';
import { RecordStatus } from '@prisma/client';
import { OptionalText } from 'src/dto/text.decorators';

export class CreateUserDto {
  @ApiProperty()
  @IsNotEmpty({
    message: i18nValidationMessage(I18N_KEYS.validation.common.is_not_empty),
  })
  name!: string;

  @ApiPropertyOptional()
  @OptionalText()
  firstName?: string;

  @ApiPropertyOptional()
  @OptionalText()
  lastName?: string;

  @ApiPropertyOptional({ enum: RecordStatus, enumName: 'RecordStatus' })
  @IsOptional()
  @IsEnum(RecordStatus, {
    message: i18nValidationMessage(I18N_KEYS.validation.common.is_enum),
  })
  status?: RecordStatus;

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
