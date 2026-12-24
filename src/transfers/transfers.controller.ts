import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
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

  @SetPermissions([PermissionEnum.PERM_TRANSFER_CREATE])
  @ApiOperationSummary(
    'Discard a transfer',
    'Returns the pieces to the source. 409 when the transfer has a delivery note or the pieces were moved again.'
  )
  @ApiUuidParam('id', 'Transfer UUID.')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete(':id')
  discard(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.transfersService.discard(id);
  }
}
