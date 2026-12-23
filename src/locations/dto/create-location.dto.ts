import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';
import { I18N_KEYS } from 'src/i18n/i18n.keys';
import { i18nValidationMessage } from 'src/i18n/i18n.validation';

export class CreateLocationDto {
  @ApiProperty({ example: 'CM' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({
    message: i18nValidationMessage(I18N_KEYS.validation.common.is_string),
  })
  @IsNotEmpty({
    message: i18nValidationMessage(I18N_KEYS.validation.common.is_not_empty),
  })
  code!: string;

  @ApiProperty({ example: 'Centralni magacin' })
  @IsString({
    message: i18nValidationMessage(I18N_KEYS.validation.common.is_string),
  })
  @IsNotEmpty({
    message: i18nValidationMessage(I18N_KEYS.validation.common.is_not_empty),
  })
  name!: string;

  @ApiPropertyOptional({ example: '' })
  @IsOptional()
  @IsString({
    message: i18nValidationMessage(I18N_KEYS.validation.common.is_string),
  })
  primaryContact?: string;

  @ApiPropertyOptional({ example: '' })
  @IsOptional()
  @IsString({
    message: i18nValidationMessage(I18N_KEYS.validation.common.is_string),
  })
  address?: string;

  @ApiPropertyOptional({
    type: String,
    format: 'date',
    nullable: true,
    example: '2026-01-15',
  })
  @IsOptional()
  @IsDateString(
    {},
    {
      message: i18nValidationMessage(
        I18N_KEYS.validation.common.is_date_string
      ),
    }
  )
  openedAt?: string | null;
}
