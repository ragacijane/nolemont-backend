import { ApiProperty } from '@nestjs/swagger';

export class LocationResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'CM' })
  code!: string;

  @ApiProperty({ example: 'Centralni magacin' })
  name!: string;

  @ApiProperty({ example: '' })
  primaryContact!: string;

  @ApiProperty({ example: '' })
  address!: string;

  @ApiProperty({
    type: String,
    format: 'date',
    nullable: true,
    example: '2026-01-15',
  })
  openedAt!: string | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    description: 'Set when the construction site is closed.',
  })
  closedAt!: Date | null;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: Date;
}
