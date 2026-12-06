import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsObject, IsOptional } from 'class-validator';
import { I18N_KEYS } from 'src/i18n/i18n.keys';
import { i18nValidationMessage } from 'src/i18n/i18n.validation';
import { GeneralFilterValueDto } from './general-filter.dto';

export class FilterDto {
  @ApiPropertyOptional({
    description: 'Field-level filters keyed by Prisma field name.',
    example: {
      name: { operator: 'LK', value: 'john' },
      createdAt: {
        operator: 'BTIN',
        value: ['2026-01-01T00:00:00.000Z', '2026-12-31T23:59:59.999Z'],
      },
    },
  })
  @IsOptional()
  @IsObject({
    message: i18nValidationMessage(I18N_KEYS.validation.common.is_object),
  })
  general?: Record<string, GeneralFilterValueDto>;

  @ApiPropertyOptional({
    description: 'Relation-level filters keyed by Prisma relation name.',
    example: {
      Role: {
        name: { operator: 'EQ', value: 'admin' },
      },
    },
  })
  @IsOptional()
  @IsObject({
    message: i18nValidationMessage(I18N_KEYS.validation.common.is_object),
  })
  related?: Record<string, Record<string, GeneralFilterValueDto>>;

  @ApiPropertyOptional({
    description:
      'Module-specific filter payload handled by the module processor.',
    example: {
      excludeEmails: ['superadmin@test.com'],
    },
  })
  @IsOptional()
  @IsObject({
    message: i18nValidationMessage(I18N_KEYS.validation.common.is_object),
  })
  specific?: Record<string, unknown>;

  @ApiPropertyOptional({
    description: 'Prisma include payload forwarded to the query.',
    example: {
      Role: {
        include: {
          Permissions: true,
        },
      },
    },
  })
  @IsOptional()
  @IsObject({
    message: i18nValidationMessage(I18N_KEYS.validation.common.is_object),
  })
  include?: Record<string, unknown>;

  @ApiPropertyOptional({ example: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: i18nValidationMessage(I18N_KEYS.validation.common.is_int) })
  skip?: number;

  @ApiPropertyOptional({ example: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: i18nValidationMessage(I18N_KEYS.validation.common.is_int) })
  take?: number;

  @ApiPropertyOptional({
    example: { createdAt: 'desc' },
    description: 'Sorting definition.',
  })
  @IsOptional()
  @IsObject({
    message: i18nValidationMessage(I18N_KEYS.validation.common.is_object),
  })
  orderBy?: {
    [key: string]: 'asc' | 'desc';
  };
}
