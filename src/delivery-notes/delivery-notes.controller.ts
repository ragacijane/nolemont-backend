import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PermissionEnum } from '@prisma/client';
import { SetPermissions } from 'src/auth/decorators/permissions.decorator';
import { CurrentUserId } from 'src/auth/decorators/user-id.decorator';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { ApiUuidParam } from 'src/swagger/decorators/api-uuid-param.decorator';
import {
  ApiAutoResponse,
  ApiOperationSummary,
} from 'src/swagger/decorators/response.decorators';
import { DeliveryNotesService } from './delivery-notes.service';
import {
  CreateDeliveryNoteDto,
  DeliveryNoteQueryDto,
  DeliveryNoteResponseDto,
} from './dto/delivery-note.dto';

/** Delivery notes document transfers, so they share the transfer permissions. */
@SetPermissions([PermissionEnum.PERM_TRANSFER_ALL, PermissionEnum.PERM_ALL])
@UseGuards(RolesGuard)
@ApiTags('Delivery notes')
@ApiBearerAuth()
@Controller('delivery-notes')
export class DeliveryNotesController {
  constructor(private readonly deliveryNotesService: DeliveryNotesService) {}

  @SetPermissions([PermissionEnum.PERM_TRANSFER_READ])
  @ApiOperationSummary('List delivery notes with their transfers')
  @ApiAutoResponse({ type: DeliveryNoteResponseDto, isArray: true })
  @Get()
  findAll(@Query() query: DeliveryNoteQueryDto) {
    return this.deliveryNotesService.findAll(query);
  }

  @SetPermissions([PermissionEnum.PERM_TRANSFER_READ])
  @ApiOperationSummary('Get delivery note by id')
  @ApiAutoResponse({ type: DeliveryNoteResponseDto })
  @ApiUuidParam('id', 'Delivery note UUID.')
  @Get(':id')
  findOne(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.deliveryNotesService.findOne(id);
  }

  @SetPermissions([PermissionEnum.PERM_TRANSFER_CREATE])
  @ApiOperationSummary(
    'Create delivery note from transfers',
    'Returns 400 for transfers with different routes and 409 when one already has a delivery note.'
  )
  @ApiAutoResponse({ type: DeliveryNoteResponseDto })
  @Post()
  create(@Body() dto: CreateDeliveryNoteDto, @CurrentUserId() userId: string) {
    return this.deliveryNotesService.create(dto, userId);
  }
}
