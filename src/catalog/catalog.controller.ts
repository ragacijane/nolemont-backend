import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseEnumPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiParam, ApiTags } from '@nestjs/swagger';
import { PermissionEnum } from '@prisma/client';
import { SetPermissions } from 'src/auth/decorators/permissions.decorator';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import {
  ApiAutoResponse,
  ApiOperationSummary,
} from 'src/swagger/decorators/response.decorators';
import { CatalogKind } from './catalog-kind.enum';
import { CatalogService } from './catalog.service';
import {
  CatalogItemResponseDto,
  CreateCatalogItemDto,
  UpdateCatalogItemDto,
} from './dto/catalog-item.dto';

const ApiKindParam = () =>
  ApiParam({ name: 'kind', enum: CatalogKind, enumName: 'CatalogKind' });
const kindPipe = new ParseEnumPipe(CatalogKind);

@SetPermissions([PermissionEnum.PERM_CATALOG_ALL, PermissionEnum.PERM_ALL])
@UseGuards(RolesGuard)
@ApiTags('Catalog')
@ApiBearerAuth()
@Controller('catalog/:kind')
export class CatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  @SetPermissions([PermissionEnum.PERM_CATALOG_READ])
  @ApiOperationSummary('List lookup items', 'Ordered by name.')
  @ApiAutoResponse({ type: CatalogItemResponseDto, isArray: true })
  @ApiKindParam()
  @Get()
  findAll(@Param('kind', kindPipe) kind: CatalogKind) {
    return this.catalogService.findAll(kind);
  }

  @SetPermissions([PermissionEnum.PERM_CATALOG_CREATE])
  @ApiOperationSummary(
    'Create lookup item',
    'Returns 409 when the code or the name already exists.'
  )
  @ApiAutoResponse({ type: CatalogItemResponseDto })
  @ApiKindParam()
  @Post()
  create(
    @Param('kind', kindPipe) kind: CatalogKind,
    @Body() dto: CreateCatalogItemDto
  ) {
    return this.catalogService.create(kind, dto);
  }

  @SetPermissions([PermissionEnum.PERM_CATALOG_UPDATE])
  @ApiOperationSummary('Update lookup item', 'The code cannot be changed.')
  @ApiAutoResponse({ type: CatalogItemResponseDto })
  @ApiKindParam()
  @Patch(':id')
  update(
    @Param('kind', kindPipe) kind: CatalogKind,
    @Param('id') id: string,
    @Body() dto: UpdateCatalogItemDto
  ) {
    return this.catalogService.update(kind, id, dto);
  }

  @SetPermissions([PermissionEnum.PERM_CATALOG_DELETE])
  @ApiOperationSummary(
    'Delete lookup item',
    'Returns 409 while articles, prefills or tool types use it.'
  )
  @ApiAutoResponse({ type: CatalogItemResponseDto })
  @ApiKindParam()
  @Delete(':id')
  remove(@Param('kind', kindPipe) kind: CatalogKind, @Param('id') id: string) {
    return this.catalogService.remove(kind, id);
  }
}
