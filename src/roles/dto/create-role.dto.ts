import { ApiProperty } from '@nestjs/swagger';
import { PermissionEnum } from '@prisma/client';
import { ArrayNotEmpty, IsArray, IsEnum, IsNotEmpty } from 'class-validator';
import { I18N_KEYS } from 'src/i18n/i18n.keys';
import { i18nValidationMessage } from 'src/i18n/i18n.validation';

export class CreateRoleDto {
  @ApiProperty()
  @IsNotEmpty({
    message: i18nValidationMessage(I18N_KEYS.validation.common.is_not_empty),
  })
  name!: string;

  @ApiProperty({
    enum: PermissionEnum,
    enumName: 'PermissionEnum',
    isArray: true,
  })
  @IsArray({
    message: i18nValidationMessage(I18N_KEYS.validation.common.is_array),
  })
  @ArrayNotEmpty({
    message: i18nValidationMessage(I18N_KEYS.validation.common.array_not_empty),
  })
  @IsEnum(PermissionEnum, {
    each: true,
    message: i18nValidationMessage(I18N_KEYS.validation.common.is_enum),
  })
  permissions!: PermissionEnum[];
}
