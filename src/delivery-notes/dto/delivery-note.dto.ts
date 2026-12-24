import { applyDecorators } from '@nestjs/common';
import {
  ApiProperty,
  ApiPropertyOptional,
  OmitType,
  PartialType,
} from '@nestjs/swagger';
import {
  ArrayNotEmpty,
  IsArray,
  IsDateString,
  IsOptional,
  IsUUID,
} from 'class-validator';
import { OptionalText } from 'src/dto/text.decorators';
import { I18N_KEYS } from 'src/i18n/i18n.keys';
import { i18nValidationMessage } from 'src/i18n/i18n.validation';
import {
  TransferLocationDto,
  TransferResponseDto,
} from 'src/transfers/dto/transfer.dto';

const dateMessage = {
  message: i18nValidationMessage(I18N_KEYS.validation.common.is_date_string),
};

export class CreateDeliveryNoteDto {
  @ApiProperty({
    type: [String],
    description:
      'Transfers without a delivery note, all with the same source and destination.',
  })
  @IsArray({
    message: i18nValidationMessage(I18N_KEYS.validation.common.is_array),
  })
  @ArrayNotEmpty({
    message: i18nValidationMessage(I18N_KEYS.validation.common.array_not_empty),
  })
  @IsUUID(undefined, {
    each: true,
    message: i18nValidationMessage(I18N_KEYS.validation.common.is_uuid),
  })
  transferIds!: string[];

  @ApiProperty({ type: String, format: 'date-time' })
  @IsDateString({}, dateMessage)
  issuedAt!: string;

  @ApiPropertyOptional({ example: 'Beograd' })
  @OptionalText()
  issuePlace?: string;

  @ApiPropertyOptional({ example: 'Petar Petrović' })
  @OptionalText()
  issuedBy?: string;

  @ApiPropertyOptional({ example: 'Jovan Jovanović' })
  @OptionalText()
  receivedBy?: string;

  @ApiPropertyOptional()
  @OptionalText()
  note?: string;
}

const TransferIds = () =>
  applyDecorators(
    IsOptional(),
    IsArray({
      message: i18nValidationMessage(I18N_KEYS.validation.common.is_array),
    }),
    IsUUID(undefined, {
      each: true,
      message: i18nValidationMessage(I18N_KEYS.validation.common.is_uuid),
    })
  );

export class UpdateDeliveryNoteDto extends PartialType(
  OmitType(CreateDeliveryNoteDto, ['transferIds'])
) {
  @ApiPropertyOptional({
    type: [String],
    description: 'Transfers without a delivery note, with the same route.',
  })
  @TransferIds()
  addTransferIds?: string[];

  @ApiPropertyOptional({
    type: [String],
    description: 'They stay as transfers without a delivery note.',
  })
  @TransferIds()
  removeTransferIds?: string[];
}

export class DeliveryNoteQueryDto {
  @ApiPropertyOptional({ description: 'Number, people, article or serial.' })
  @OptionalText()
  search?: string;

  @ApiPropertyOptional({ description: 'Source or destination.' })
  @OptionalText()
  locationId?: string;
}

export class DeliveryNoteResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: '142/2026' })
  number!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  issuedAt!: Date;

  @ApiProperty()
  issuePlace!: string;

  @ApiProperty()
  issuedBy!: string;

  @ApiProperty()
  receivedBy!: string;

  @ApiProperty()
  note!: string;

  @ApiProperty({ type: TransferLocationDto })
  fromLocation!: TransferLocationDto;

  @ApiProperty({ type: TransferLocationDto })
  toLocation!: TransferLocationDto;

  @ApiProperty({ description: 'Name of the user who created the note.' })
  createdBy!: string;

  @ApiProperty({ type: [TransferResponseDto] })
  transfers!: TransferResponseDto[];
}
