import {
  ApiProperty,
  ApiPropertyOptional,
  OmitType,
  PartialType,
} from '@nestjs/swagger';
import { SerialNumberStatus } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
} from 'class-validator';
import { OptionalText, RequiredText } from 'src/dto/text.decorators';
import { I18N_KEYS } from 'src/i18n/i18n.keys';
import { i18nValidationMessage } from 'src/i18n/i18n.validation';

/** Where the pieces of an article are and in what condition. */
export enum ArticleAvailability {
  /** In the central warehouse and ready to be handed out. */
  AVAILABLE = 'AVAILABLE',
  /** On a construction site. */
  IN_USE = 'IN_USE',
  MAINTENANCE = 'MAINTENANCE',
  RESERVED = 'RESERVED',
}

export enum ArticleSort {
  PURCHASE_DATE_DESC = 'purchaseDateDesc',
  PURCHASE_DATE_ASC = 'purchaseDateAsc',
  NAME_ASC = 'nameAsc',
  NAME_DESC = 'nameDesc',
}

/** New pieces: serial numbers for serial tracked articles, else a quantity. */
export class AddArticleStockDto {
  @ApiPropertyOptional({ type: [String], example: ['SN-1001', 'SN-1002'] })
  @IsOptional()
  @IsArray({
    message: i18nValidationMessage(I18N_KEYS.validation.common.is_array),
  })
  @IsString({
    each: true,
    message: i18nValidationMessage(I18N_KEYS.validation.common.is_string),
  })
  serialNumbers?: string[];

  @ApiPropertyOptional({ example: 20, minimum: 1 })
  @IsOptional()
  @IsInt({ message: i18nValidationMessage(I18N_KEYS.validation.common.is_int) })
  @Min(1, { message: i18nValidationMessage(I18N_KEYS.validation.common.min) })
  @Max(1_000_000, {
    message: i18nValidationMessage(I18N_KEYS.validation.common.max),
  })
  quantity?: number;
}

export class CreateArticleDto extends AddArticleStockDto {
  @ApiProperty({ example: 'AL-0014' })
  @RequiredText()
  code!: string;

  @ApiProperty({ example: 'Akumulatorska bušilica-odvijač' })
  @RequiredText()
  name!: string;

  @ApiProperty({
    description:
      'true: every piece has a serial number. false: only the quantity is tracked. Cannot be changed later.',
  })
  @IsBoolean()
  serialTracked!: boolean;

  @ApiPropertyOptional({ example: 'kom' })
  @OptionalText()
  unit?: string;

  @ApiPropertyOptional()
  @OptionalText()
  brandId?: string;

  @ApiPropertyOptional({ example: 'DDF482' })
  @OptionalText()
  modelNumber?: string;

  @ApiPropertyOptional()
  @OptionalText()
  catalogNumber?: string;

  @ApiPropertyOptional()
  @OptionalText()
  description?: string;

  @ApiProperty()
  @RequiredText()
  categoryId!: string;

  @ApiPropertyOptional()
  @OptionalText()
  toolGroupId?: string;

  @ApiPropertyOptional()
  @OptionalText()
  toolTypeId?: string;

  @ApiPropertyOptional()
  @OptionalText()
  impactTypeId?: string;

  @ApiPropertyOptional()
  @OptionalText()
  powerSourceId?: string;

  @ApiPropertyOptional({ example: '/images/tool-catalog/makita/ddf482.webp' })
  @OptionalText()
  @Matches(/^(\/images\/.*)?$/, {
    message: i18nValidationMessage(I18N_KEYS.validation.common.is_image_path),
  })
  imagePath?: string;

  @ApiPropertyOptional({ type: String, format: 'date', nullable: true })
  @IsOptional()
  @IsDateString(
    {},
    {
      message: i18nValidationMessage(
        I18N_KEYS.validation.common.is_date_string
      ),
    }
  )
  purchaseDate?: string | null;

  @ApiPropertyOptional()
  @OptionalText()
  vendor?: string;

  @ApiPropertyOptional()
  @OptionalText()
  invoiceNumber?: string;
}

/** Pieces, code and tracking mode are not editable here. */
export class UpdateArticleDto extends PartialType(
  OmitType(CreateArticleDto, [
    'code',
    'serialTracked',
    'serialNumbers',
    'quantity',
  ] as const)
) {}

export class UpdateSerialNumberDto {
  @ApiPropertyOptional()
  @IsOptional()
  @RequiredText()
  serialNumber?: string;

  @ApiPropertyOptional()
  @OptionalText()
  note?: string;

  @ApiPropertyOptional({
    enum: SerialNumberStatus,
    enumName: 'SerialNumberStatus',
  })
  @IsOptional()
  @IsEnum(SerialNumberStatus, {
    message: i18nValidationMessage(I18N_KEYS.validation.common.is_enum),
  })
  status?: SerialNumberStatus;
}

export class ArticleQueryDto {
  @ApiPropertyOptional({
    description:
      'Every word must match the name, code, brand, model, catalog number, invoice or a serial number.',
  })
  @OptionalText()
  search?: string;

  @ApiPropertyOptional()
  @OptionalText()
  categoryId?: string;

  @ApiPropertyOptional()
  @OptionalText()
  brandId?: string;

  @ApiPropertyOptional()
  @OptionalText()
  powerSourceId?: string;

  @ApiPropertyOptional()
  @OptionalText()
  toolGroupId?: string;

  @ApiPropertyOptional()
  @OptionalText()
  toolTypeId?: string;

  @ApiPropertyOptional()
  @OptionalText()
  impactTypeId?: string;

  @ApiPropertyOptional()
  @OptionalText()
  locationId?: string;

  @ApiPropertyOptional({
    enum: ArticleAvailability,
    enumName: 'ArticleAvailability',
  })
  @IsOptional()
  @IsEnum(ArticleAvailability)
  status?: ArticleAvailability;

  @ApiPropertyOptional({ enum: ArticleSort, enumName: 'ArticleSort' })
  @IsOptional()
  @IsEnum(ArticleSort)
  sortBy?: ArticleSort;

  @ApiPropertyOptional({ minimum: 0, example: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  page?: number;

  @ApiPropertyOptional({
    minimum: 1,
    description: 'Without it all matching articles are returned.',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  pageSize?: number;
}

export class SerialNumberResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'SN-1001' })
  serialNumber!: string;

  @ApiProperty()
  note!: string;

  @ApiProperty({ enum: SerialNumberStatus, enumName: 'SerialNumberStatus' })
  status!: SerialNumberStatus;

  @ApiProperty({ format: 'uuid' })
  locationId!: string;
}

export class ArticleStockResponseDto {
  @ApiProperty({ format: 'uuid' })
  locationId!: string;

  @ApiProperty()
  quantity!: number;
}

export class ArticleResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'AL-0014' })
  code!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  serialTracked!: boolean;

  @ApiProperty({ example: 'kom' })
  unit!: string;

  @ApiProperty({ type: String, nullable: true })
  brandId!: string | null;

  @ApiProperty({ type: String, nullable: true, example: 'Makita' })
  brandName!: string | null;

  @ApiProperty({ type: String, nullable: true })
  modelNumber!: string | null;

  @ApiProperty({ type: String, nullable: true })
  catalogNumber!: string | null;

  @ApiProperty({ type: String, nullable: true })
  description!: string | null;

  @ApiProperty()
  categoryId!: string;

  @ApiProperty({ type: String, nullable: true })
  toolGroupId!: string | null;

  @ApiProperty({ type: String, nullable: true })
  toolTypeId!: string | null;

  @ApiProperty({ type: String, nullable: true })
  impactTypeId!: string | null;

  @ApiProperty({ type: String, nullable: true })
  powerSourceId!: string | null;

  @ApiProperty({ description: 'Static catalog image.' })
  imagePath!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Uploaded image (GET /files/:id); replaces imagePath.',
  })
  imageFileId!: string | null;

  @ApiProperty({ type: String, format: 'date', nullable: true })
  purchaseDate!: string | null;

  @ApiProperty()
  vendor!: string;

  @ApiProperty()
  invoiceNumber!: string;

  @ApiProperty({ type: [ArticleStockResponseDto] })
  stock!: ArticleStockResponseDto[];

  @ApiProperty({ type: [SerialNumberResponseDto] })
  serialNumbers!: SerialNumberResponseDto[];

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: Date;
}

export class ArticlePageResponseDto {
  @ApiProperty({ type: [ArticleResponseDto] })
  items!: ArticleResponseDto[];

  @ApiProperty({ description: 'Articles that match the filters.' })
  total!: number;

  @ApiProperty({ description: 'All articles.' })
  totalAll!: number;
}
