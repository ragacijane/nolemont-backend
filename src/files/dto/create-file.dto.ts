import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsNumber } from 'class-validator';
import { I18N_KEYS } from 'src/i18n/i18n.keys';
import { i18nValidationMessage } from 'src/i18n/i18n.validation';

export class CreateFileDto {
  @ApiProperty()
  @IsNotEmpty({
    message: i18nValidationMessage(I18N_KEYS.validation.common.is_not_empty),
  })
  name!: string;

  @ApiProperty()
  @IsNotEmpty({
    message: i18nValidationMessage(I18N_KEYS.validation.common.is_not_empty),
  })
  mimeType!: string;

  @ApiProperty()
  @IsNotEmpty({
    message: i18nValidationMessage(I18N_KEYS.validation.common.is_not_empty),
  })
  @IsNumber(
    {},
    { message: i18nValidationMessage(I18N_KEYS.validation.common.is_number) }
  )
  @Transform(({ value }) => parseInt(value))
  size!: number;

  @ApiProperty()
  @IsNotEmpty({
    message: i18nValidationMessage(I18N_KEYS.validation.common.is_not_empty),
  })
  private!: boolean;
}
