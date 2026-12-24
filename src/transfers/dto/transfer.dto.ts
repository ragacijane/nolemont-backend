import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsBooleanString,
  IsDateString,
  IsInt,
  IsOptional,
  IsUUID,
  Min,
} from 'class-validator';
import { OptionalText } from 'src/dto/text.decorators';
import { I18N_KEYS } from 'src/i18n/i18n.keys';
import { i18nValidationMessage } from 'src/i18n/i18n.validation';

const uuidMessage = {
  message: i18nValidationMessage(I18N_KEYS.validation.common.is_uuid),
};
const dateMessage = {
  message: i18nValidationMessage(I18N_KEYS.validation.common.is_date_string),
};

export class CreateTransferDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID(undefined, uuidMessage)
  articleId!: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID(undefined, uuidMessage)
  fromLocationId!: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID(undefined, uuidMessage)
  toLocationId!: string;

  @ApiPropertyOptional({
    type: [String],
    description: 'The exact pieces. Required for serial tracked articles.',
  })
  @IsOptional()
  @IsArray({
    message: i18nValidationMessage(I18N_KEYS.validation.common.is_array),
  })
  @IsUUID(undefined, { each: true, ...uuidMessage })
  serialNumberIds?: string[];

  @ApiPropertyOptional({
    minimum: 1,
    description: 'Required for articles without serial numbers.',
  })
  @IsOptional()
  @IsInt({ message: i18nValidationMessage(I18N_KEYS.validation.common.is_int) })
  @Min(1, { message: i18nValidationMessage(I18N_KEYS.validation.common.min) })
  quantity?: number;

  @ApiProperty({ type: String, format: 'date', example: '2026-12-23' })
  @IsDateString({}, dateMessage)
  transferDate!: string;

  @ApiPropertyOptional()
  @OptionalText()
  note?: string;
}

export class TransferQueryDto {
  @ApiPropertyOptional()
  @OptionalText()
  search?: string;

  @ApiPropertyOptional()
  @OptionalText()
  articleId?: string;

  @ApiPropertyOptional({ description: 'Source or destination.' })
  @OptionalText()
  locationId?: string;

  @ApiPropertyOptional({ type: String, format: 'date' })
  @IsOptional()
  @IsDateString({}, dateMessage)
  dateFrom?: string;

  @ApiPropertyOptional({ type: String, format: 'date' })
  @IsOptional()
  @IsDateString({}, dateMessage)
  dateTo?: string;

  @ApiPropertyOptional({
    enum: ['true', 'false'],
    description: 'true: with a delivery note, false: still without one.',
  })
  @IsOptional()
  @IsBooleanString()
  hasDeliveryNote?: string;
}

export class TransferArticleDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  code!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty({ type: String, nullable: true })
  brandName!: string | null;

  @ApiProperty({ type: String, nullable: true })
  modelNumber!: string | null;

  @ApiProperty({ example: 'kom' })
  unit!: string;
}

export class TransferLocationDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  address!: string;
}

export class TransferDeliveryNoteDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: '142/2026' })
  number!: string;
}

export class TransferResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ type: TransferArticleDto })
  article!: TransferArticleDto;

  @ApiProperty({ type: TransferLocationDto })
  fromLocation!: TransferLocationDto;

  @ApiProperty({ type: TransferLocationDto })
  toLocation!: TransferLocationDto;

  @ApiProperty()
  quantity!: number;

  @ApiProperty({ type: [String], example: ['SN-1001'] })
  serialNumbers!: string[];

  @ApiProperty({ type: String, format: 'date' })
  transferDate!: string;

  @ApiProperty()
  note!: string;

  @ApiProperty({ description: 'Name of the user who entered the transfer.' })
  createdBy!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: Date;

  @ApiPropertyOptional({ type: TransferDeliveryNoteDto })
  deliveryNote?: TransferDeliveryNoteDto;
}
