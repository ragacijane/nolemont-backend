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
import { CurrentUserId } from 'src/auth/decorators/user-id.decorator';
import { FilterDto } from 'src/dto/filter.dto';
import { ApiUuidParam } from 'src/swagger/decorators/api-uuid-param.decorator';
import {
  ApiAutoResponse,
  ApiOperationSummary,
} from 'src/swagger/decorators/response.decorators';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import {
  UserFilterResponseDto,
  UserResponseDto,
} from './dto/user-response.dto';
import { toUserResponse } from './users.mapper';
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
  @ApiAutoResponse({ type: UserResponseDto })
  @Post()
  async create(@Body() createUserDto: CreateUserDto) {
    const { id } = await this.usersService.create(createUserDto);

    return this.findOne(id);
  }

  @SetPermissions([PermissionEnum.PERM_USER_READ])
  @ApiOperationSummary(
    'List users',
    'Requires one of: PERM_USER_READ, PERM_USER_ALL, PERM_ALL.'
  )
  @ApiAutoResponse({ type: UserResponseDto, isArray: true })
  @Get()
  async findAll() {
    return (await this.usersService.findAll()).map(toUserResponse);
  }

  @SetPermissions([PermissionEnum.PERM_USER_READ])
  @ApiOperationSummary(
    'Filter users',
    'Requires one of: PERM_USER_READ, PERM_USER_ALL, PERM_ALL.'
  )
  @ApiAutoResponse({ type: UserFilterResponseDto })
  @Post('filter')
  async filterAll(@Body() filter: FilterDto) {
    const { data, totalCount } = await this.usersService.filterAll(filter);

    return { data: data.map(toUserResponse), totalCount };
  }

  @SetPermissions([PermissionEnum.PERM_USER_READ])
  @ApiOperationSummary(
    'Get user by id',
    'Requires one of: PERM_USER_READ, PERM_USER_ALL, PERM_ALL.'
  )
  @ApiAutoResponse({ type: UserResponseDto })
  @ApiUuidParam('id', 'User UUID.')
  @Get(':id')
  async findOne(@Param('id', new ParseUUIDPipe()) id: string) {
    return toUserResponse(await this.usersService.findOne(id));
  }

  @SetPermissions([PermissionEnum.PERM_USER_UPDATE])
  @ApiOperationSummary(
    'Update user',
    'Requires one of: PERM_USER_UPDATE, PERM_USER_ALL, PERM_ALL.'
  )
  @ApiAutoResponse({ type: UserResponseDto })
  @ApiUuidParam('id', 'User UUID.')
  @Patch(':id')
  async update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() updateUserDto: UpdateUserDto,
    @CurrentUserId() currentUserId?: string
  ) {
    await this.usersService.update(id, updateUserDto, currentUserId);

    return this.findOne(id);
  }

  @SetPermissions([PermissionEnum.PERM_USER_DELETE])
  @ApiOperationSummary(
    'Delete user',
    'Requires one of: PERM_USER_DELETE, PERM_USER_ALL, PERM_ALL.'
  )
  @ApiAutoResponse({ type: UserResponseDto })
  @ApiUuidParam('id', 'User UUID.')
  @Delete(':id')
  async remove(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUserId() currentUserId?: string
  ) {
    return toUserResponse(await this.usersService.remove(id, currentUserId));
  }
}
