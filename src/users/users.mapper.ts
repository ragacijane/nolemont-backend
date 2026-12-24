import { Role, User } from '@prisma/client';
import { UserResponseDto } from './dto/user-response.dto';

export function toUserResponse(
  user: User & { Role?: Pick<Role, 'name'> }
): UserResponseDto {
  return {
    id: user.id,
    name: user.name,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    status: user.status,
    roleId: user.roleId,
    roleName: user.Role?.name ?? null,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}
