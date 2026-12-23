import { ApiProperty } from '@nestjs/swagger';
import { PermissionEnum } from '@prisma/client';

export class AuthPermissionResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ enum: PermissionEnum, enumName: 'PermissionEnum' })
  permission!: PermissionEnum;
}

export class AuthRoleResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty({ type: [AuthPermissionResponseDto] })
  Permissions!: AuthPermissionResponseDto[];
}

export class AuthUserResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  email!: string;

  @ApiProperty({ format: 'uuid' })
  roleId!: string;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;

  @ApiProperty({ type: AuthRoleResponseDto })
  Role!: AuthRoleResponseDto;
}

export class AuthSessionResponseDto {
  @ApiProperty({ type: AuthUserResponseDto })
  user!: AuthUserResponseDto;
}
