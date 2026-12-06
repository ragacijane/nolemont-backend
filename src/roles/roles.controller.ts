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
import { ApiBearerAuth, ApiQuery, ApiTags } from '@nestjs/swagger';
import { PermissionEnum } from '@prisma/client';
import { SetPermissions } from 'src/auth/decorators/permissions.decorator';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { FilterDto } from 'src/dto/filter.dto';
import { ApiUuidParam } from 'src/swagger/decorators/api-uuid-param.decorator';
import {
  ApiAutoResponse,
  ApiOperationSummary,
} from 'src/swagger/decorators/response.decorators';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { RolesService } from './roles.service';

@SetPermissions([PermissionEnum.PERM_ROLE_ALL, PermissionEnum.PERM_ALL])
@UseGuards(RolesGuard)
@ApiTags('Roles')
@ApiBearerAuth()
@Controller('roles')
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @SetPermissions([PermissionEnum.PERM_ROLE_CREATE])
  @ApiOperationSummary(
    'Create role',
    'Requires one of: PERM_ROLE_CREATE, PERM_ROLE_ALL, PERM_ALL.'
  )
  @ApiAutoResponse()
  @Post()
  create(@Body() createRoleDto: CreateRoleDto) {
    return this.rolesService.create(createRoleDto);
  }

  @SetPermissions([PermissionEnum.PERM_ROLE_READ])
  @ApiOperationSummary(
    'List roles',
    'Requires one of: PERM_ROLE_READ, PERM_ROLE_ALL, PERM_ALL.'
  )
  @ApiAutoResponse()
  @ApiQuery({
    name: 'skip',
    type: Number,
    description: 'Define the skip number',
    required: false,
  })
  @ApiQuery({
    name: 'take',
    type: Number,
    description: 'Define the take number',
    required: false,
  })
  @Get()
  findAll(@Body() filterResultsDto: FilterDto) {
    return this.rolesService.findAll(filterResultsDto);
  }

  @SetPermissions([PermissionEnum.PERM_ROLE_READ])
  @ApiOperationSummary(
    'Get role by id',
    'Requires one of: PERM_ROLE_READ, PERM_ROLE_ALL, PERM_ALL.'
  )
  @ApiAutoResponse()
  @ApiUuidParam('id', 'Role UUID.')
  @Get(':id')
  findOne(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.rolesService.findOne(id);
  }

  @SetPermissions([PermissionEnum.PERM_ROLE_READ])
  @ApiOperationSummary(
    'Filter roles',
    'Requires one of: PERM_ROLE_READ, PERM_ROLE_ALL, PERM_ALL.'
  )
  @ApiAutoResponse()
  @Post('filter')
  filterAll(@Body() filter: FilterDto) {
    return this.rolesService.filterAll(filter);
  }

  @SetPermissions([PermissionEnum.PERM_ROLE_UPDATE])
  @ApiOperationSummary(
    'Update role',
    'Requires one of: PERM_ROLE_UPDATE, PERM_ROLE_ALL, PERM_ALL.'
  )
  @ApiAutoResponse()
  @ApiUuidParam('id', 'Role UUID.')
  @Patch(':id')
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() updateRoleDto: UpdateRoleDto
  ) {
    return this.rolesService.update(id, updateRoleDto);
  }

  @SetPermissions([PermissionEnum.PERM_ROLE_DELETE])
  @ApiOperationSummary(
    'Delete role',
    'Requires one of: PERM_ROLE_DELETE, PERM_ROLE_ALL, PERM_ALL.'
  )
  @ApiAutoResponse()
  @ApiUuidParam('id', 'Role UUID.')
  @Delete(':id')
  remove(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.rolesService.remove(id);
  }
}
