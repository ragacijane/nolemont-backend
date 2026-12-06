import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';
import { I18N_KEYS } from 'src/i18n/i18n.keys';
import { i18nValidationMessage } from 'src/i18n/i18n.validation';

export class PresignedUrlOptionsDto {
  @ApiProperty()
  @IsString({
    message: i18nValidationMessage(I18N_KEYS.validation.common.is_string),
  })
  @IsNotEmpty({
    message: i18nValidationMessage(I18N_KEYS.validation.common.is_not_empty),
  })
  key!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString({
    message: i18nValidationMessage(I18N_KEYS.validation.common.is_string),
  })
  @IsNotEmpty({
    message: i18nValidationMessage(I18N_KEYS.validation.common.is_not_empty),
  })
  contentType?: string;

  @ApiPropertyOptional({ default: 900 })
  @IsOptional()
  @IsInt({ message: i18nValidationMessage(I18N_KEYS.validation.common.is_int) })
  @Min(1, { message: i18nValidationMessage(I18N_KEYS.validation.common.min) })
  expiresIn?: number;
}
