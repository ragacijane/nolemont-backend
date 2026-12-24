import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { RecordStatus } from '@prisma/client';
import { IsEnum, IsOptional, Matches } from 'class-validator';
import { OptionalText, RequiredText } from 'src/dto/text.decorators';
import { I18N_KEYS } from 'src/i18n/i18n.keys';
import { i18nValidationMessage } from 'src/i18n/i18n.validation';

export class CreateArticlePrefillDto {
  @ApiProperty()
  @RequiredText()
  brandId!: string;

  @ApiProperty({ example: 'Akumulatorska bušilica-odvijač' })
  @RequiredText()
  name!: string;

  @ApiProperty({ example: 'DDF482' })
  @RequiredText()
  modelNumber!: string;

  @ApiPropertyOptional()
  @OptionalText()
  catalogNumber?: string;

  @ApiProperty()
  @RequiredText()
  categoryId!: string;

  @ApiProperty()
  @RequiredText()
  powerSourceId!: string;

  @ApiProperty()
  @RequiredText()
  toolGroupId!: string;

  @ApiProperty()
  @RequiredText()
  toolTypeId!: string;

  @ApiProperty()
  @RequiredText()
  impactTypeId!: string;

  @ApiPropertyOptional()
  @OptionalText()
  serialNumberHint?: string;

  @ApiPropertyOptional({ example: '/images/tool-catalog/makita/ddf482.webp' })
  @OptionalText()
  @Matches(/^(\/images\/.*)?$/, {
    message: i18nValidationMessage(I18N_KEYS.validation.common.is_image_path),
  })
  imagePath?: string;

  @ApiPropertyOptional({ enum: RecordStatus, enumName: 'RecordStatus' })
  @IsOptional()
  @IsEnum(RecordStatus, {
    message: i18nValidationMessage(I18N_KEYS.validation.common.is_enum),
  })
  status?: RecordStatus;
}

export class UpdateArticlePrefillDto extends PartialType(
  CreateArticlePrefillDto
) {}

export class ArticlePrefillResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  brandId!: string;

  @ApiProperty({ example: 'Makita' })
  brandName!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  modelNumber!: string;

  @ApiProperty()
  catalogNumber!: string;

  @ApiProperty()
  categoryId!: string;

  @ApiProperty()
  powerSourceId!: string;

  @ApiProperty()
  toolGroupId!: string;

  @ApiProperty()
  toolTypeId!: string;

  @ApiProperty()
  impactTypeId!: string;

  @ApiProperty()
  serialNumberHint!: string;

  @ApiProperty()
  imagePath!: string;

  @ApiProperty({ enum: RecordStatus, enumName: 'RecordStatus' })
  status!: RecordStatus;
}
