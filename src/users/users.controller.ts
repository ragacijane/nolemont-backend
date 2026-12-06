import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  ParseUUIDPipe,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PermissionEnum } from '@prisma/client';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { SetPermissions } from 'src/auth/decorators/permissions.decorator';
import { FilterDto } from 'src/dto/filter.dto';
import { ApiUuidParam } from 'src/swagger/decorators/api-uuid-param.decorator';
import {
  ApiAutoResponse,
  ApiOperationSummary,
} from 'src/swagger/decorators/response.decorators';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UsersService } from './users.service';

@SetPermissions([PermissionEnum.PERM_USER_ALL, PermissionEnum.PERM_ALL])
@UseGuards(RolesGuard)
@ApiTags('Users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @SetPermissions([PermissionEnum.PERM_USER_CREATE])
  @ApiOperationSummary(
    'Create user',
    'Requires one of: PERM_USER_CREATE, PERM_USER_ALL, PERM_ALL.'
  )
  @ApiAutoResponse()
  @Post()
  create(@Body() createUserDto: CreateUserDto) {
    return this.usersService.create(createUserDto);
  }

  @SetPermissions([PermissionEnum.PERM_USER_READ])
  @ApiOperationSummary(
    'Filter users',
    'Requires one of: PERM_USER_READ, PERM_USER_ALL, PERM_ALL.'
  )
  @ApiAutoResponse()
  @Post('filter')
  filterAll(@Body() filter: FilterDto) {
    return this.usersService.filterAll(filter);
  }

  @SetPermissions([PermissionEnum.PERM_USER_READ])
  @ApiOperationSummary(
    'Get user by id',
    'Requires one of: PERM_USER_READ, PERM_USER_ALL, PERM_ALL.'
  )
  @ApiAutoResponse()
  @ApiUuidParam('id', 'User UUID.')
  @Get(':id')
  findOne(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.usersService.findOne(id);
  }

  @SetPermissions([PermissionEnum.PERM_USER_UPDATE])
  @ApiOperationSummary(
    'Update user',
    'Requires one of: PERM_USER_UPDATE, PERM_USER_ALL, PERM_ALL.'
  )
  @ApiAutoResponse()
  @ApiUuidParam('id', 'User UUID.')
  @Patch(':id')
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() updateUserDto: UpdateUserDto
  ) {
    return this.usersService.update(id, updateUserDto);
  }

  @SetPermissions([PermissionEnum.PERM_USER_DELETE])
  @ApiOperationSummary(
    'Delete user',
    'Requires one of: PERM_USER_DELETE, PERM_USER_ALL, PERM_ALL.'
  )
  @ApiAutoResponse()
  @ApiUuidParam('id', 'User UUID.')
  @Delete(':id')
  remove(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.usersService.remove(id);
  }
}
