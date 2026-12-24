import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PermissionEnum } from '@prisma/client';
import { SetPermissions } from 'src/auth/decorators/permissions.decorator';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { ApiUuidParam } from 'src/swagger/decorators/api-uuid-param.decorator';
import {
  ApiAutoResponse,
  ApiOperationSummary,
} from 'src/swagger/decorators/response.decorators';
import { CreateLocationDto } from './dto/create-location.dto';
import { LocationResponseDto } from './dto/location-response.dto';
import { UpdateLocationDto } from './dto/update-location.dto';
import { LocationsService } from './locations.service';

@SetPermissions([PermissionEnum.PERM_LOCATION_ALL, PermissionEnum.PERM_ALL])
@UseGuards(RolesGuard)
@ApiTags('Locations')
@ApiBearerAuth()
@Controller('locations')
export class LocationsController {
  constructor(private readonly locationsService: LocationsService) {}

  @SetPermissions([PermissionEnum.PERM_LOCATION_CREATE])
  @ApiOperationSummary(
    'Create location',
    'Requires one of: PERM_LOCATION_CREATE, PERM_LOCATION_ALL, PERM_ALL. Returns 409 when the code already exists.'
  )
  @ApiAutoResponse({ type: LocationResponseDto })
  @Post()
  create(@Body() createLocationDto: CreateLocationDto) {
    return this.locationsService.create(createLocationDto);
  }

  @SetPermissions([PermissionEnum.PERM_LOCATION_READ])
  @ApiOperationSummary(
    'List locations',
    'Requires one of: PERM_LOCATION_READ, PERM_LOCATION_ALL, PERM_ALL. Ordered by name.'
  )
  @ApiAutoResponse({ type: LocationResponseDto, isArray: true })
  @Get()
  findAll() {
    return this.locationsService.findAll();
  }

  @SetPermissions([PermissionEnum.PERM_LOCATION_READ])
  @ApiOperationSummary(
    'Get location by id',
    'Requires one of: PERM_LOCATION_READ, PERM_LOCATION_ALL, PERM_ALL.'
  )
  @ApiAutoResponse({ type: LocationResponseDto })
  @ApiUuidParam('id', 'Location UUID.')
  @Get(':id')
  findOne(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.locationsService.findOne(id);
  }

  @SetPermissions([PermissionEnum.PERM_LOCATION_UPDATE])
  @ApiOperationSummary(
    'Update location',
    'Requires one of: PERM_LOCATION_UPDATE, PERM_LOCATION_ALL, PERM_ALL. Returns 409 when the code already exists.'
  )
  @ApiAutoResponse({ type: LocationResponseDto })
  @ApiUuidParam('id', 'Location UUID.')
  @Patch(':id')
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() updateLocationDto: UpdateLocationDto
  ) {
    return this.locationsService.update(id, updateLocationDto);
  }

  @SetPermissions([PermissionEnum.PERM_LOCATION_UPDATE])
  @ApiOperationSummary(
    'Close construction site',
    'Requires one of: PERM_LOCATION_UPDATE, PERM_LOCATION_ALL, PERM_ALL. Returns 409 while the site has tools or transfers without a delivery note, and for the central warehouse.'
  )
  @ApiAutoResponse({ type: LocationResponseDto })
  @ApiUuidParam('id', 'Location UUID.')
  @Post(':id/close')
  close(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.locationsService.close(id);
  }

  @SetPermissions([PermissionEnum.PERM_LOCATION_UPDATE])
  @ApiOperationSummary(
    'Reopen construction site',
    'Requires one of: PERM_LOCATION_UPDATE, PERM_LOCATION_ALL, PERM_ALL.'
  )
  @ApiAutoResponse({ type: LocationResponseDto })
  @ApiUuidParam('id', 'Location UUID.')
  @Post(':id/reopen')
  reopen(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.locationsService.reopen(id);
  }

  @SetPermissions([PermissionEnum.PERM_LOCATION_DELETE])
  @ApiOperationSummary(
    'Delete location',
    'Requires one of: PERM_LOCATION_DELETE, PERM_LOCATION_ALL, PERM_ALL. Returns 409 while the location is still referenced.'
  )
  @ApiAutoResponse({ type: LocationResponseDto })
  @ApiUuidParam('id', 'Location UUID.')
  @Delete(':id')
  remove(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.locationsService.remove(id);
  }
}
