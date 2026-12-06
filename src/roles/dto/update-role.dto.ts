import { ApiProperty } from '@nestjs/swagger';
import { PermissionEnum } from '@prisma/client';
import { IsArray, IsEnum, IsNotEmpty, IsOptional } from 'class-validator';
import { I18N_KEYS } from 'src/i18n/i18n.keys';
import { i18nValidationMessage } from 'src/i18n/i18n.validation';

export class UpdateRoleDto {
  @ApiProperty()
  @IsOptional()
  @IsNotEmpty({
    message: i18nValidationMessage(I18N_KEYS.validation.common.is_not_empty),
  })
  name?: string;

  @ApiProperty({
    enum: PermissionEnum,
    enumName: 'PermissionEnum',
    isArray: true,
  })
  @IsArray({
    message: i18nValidationMessage(I18N_KEYS.validation.common.is_array),
  })
  @IsOptional()
  @IsEnum(PermissionEnum, {
    each: true,
    message: i18nValidationMessage(I18N_KEYS.validation.common.is_enum),
  })
  permissions?: PermissionEnum[];
}
