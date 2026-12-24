import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PermissionEnum } from '@prisma/client';
import { SetPermissions } from 'src/auth/decorators/permissions.decorator';
import { CurrentUserId } from 'src/auth/decorators/user-id.decorator';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import {
  ApiAutoResponse,
  ApiOperationSummary,
} from 'src/swagger/decorators/response.decorators';
import {
  CreateTransferDto,
  TransferQueryDto,
  TransferResponseDto,
} from './dto/transfer.dto';
import { TransfersService } from './transfers.service';

@SetPermissions([PermissionEnum.PERM_TRANSFER_ALL, PermissionEnum.PERM_ALL])
@UseGuards(RolesGuard)
@ApiTags('Transfers')
@ApiBearerAuth()
@Controller('transfers')
export class TransfersController {
  constructor(private readonly transfersService: TransfersService) {}

  @SetPermissions([PermissionEnum.PERM_TRANSFER_READ])
  @ApiOperationSummary('List transfers', 'Newest first.')
  @ApiAutoResponse({ type: TransferResponseDto, isArray: true })
  @Get()
  findAll(@Query() query: TransferQueryDto) {
    return this.transfersService.findAll(query);
  }

  @SetPermissions([PermissionEnum.PERM_TRANSFER_CREATE])
  @ApiOperationSummary(
    'Move pieces of an article',
    'Returns 409 when the pieces are not at the source location.'
  )
  @ApiAutoResponse({ type: TransferResponseDto })
  @Post()
  create(@Body() dto: CreateTransferDto, @CurrentUserId() userId: string) {
    return this.transfersService.create(dto, userId);
  }
}
