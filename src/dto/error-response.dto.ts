import { ApiProperty } from '@nestjs/swagger';

export class ErrorResponseDto {
  @ApiProperty({ example: 400 })
  statusCode!: number;

  @ApiProperty({ example: 'Bad Request.' })
  message!: string;

  @ApiProperty({
    example: ['email must be an email', 'password should not be empty'],
    type: [String],
  })
  errors!: string[];
}
