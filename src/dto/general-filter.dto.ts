import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty } from 'class-validator';
import { FilterOperator } from 'src/enum/FilterOperator';
import { I18N_KEYS } from 'src/i18n/i18n.keys';
import { i18nValidationMessage } from 'src/i18n/i18n.validation';

export class GeneralFilterValueDto {
  @ApiProperty({
    enum: FilterOperator,
    enumName: 'FilterOperator',
    example: FilterOperator.LK,
  })
  @IsEnum(FilterOperator, {
    message: i18nValidationMessage(I18N_KEYS.validation.common.is_enum),
  })
  operator!: FilterOperator;

  @ApiProperty({
    description: 'Filter value. For BTIN/BTEX send a two-item array.',
    example: 'john',
  })
  @IsNotEmpty({
    message: i18nValidationMessage(I18N_KEYS.validation.common.is_not_empty),
  })
  value!: unknown;
}
