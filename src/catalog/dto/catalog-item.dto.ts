import {
  ApiProperty,
  ApiPropertyOptional,
  OmitType,
  PartialType,
} from '@nestjs/swagger';
import { OptionalText, RequiredText } from 'src/dto/text.decorators';

export class CreateCatalogItemDto {
  @ApiProperty({ example: 'MAKITA' })
  @RequiredText()
  code!: string;

  @ApiProperty({ example: 'Makita' })
  @RequiredText()
  name!: string;

  @ApiPropertyOptional({ example: '' })
  @OptionalText()
  description?: string;

  @ApiPropertyOptional({
    description: 'Tool group id. Required for tool-types, ignored otherwise.',
  })
  @OptionalText()
  groupId?: string;
}

/** The code is stable and cannot be changed. */
export class UpdateCatalogItemDto extends PartialType(
  OmitType(CreateCatalogItemDto, ['code'] as const)
) {}

export class CatalogItemResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty({ example: 'MAKITA' })
  code!: string;

  @ApiProperty({ example: 'Makita' })
  name!: string;

  @ApiProperty({ example: '' })
  description!: string;

  @ApiPropertyOptional({ description: 'Only for tool-types.' })
  groupId?: string;
}
