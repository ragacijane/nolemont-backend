import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PermissionEnum } from '@prisma/client';
import { SetPermissions } from 'src/auth/decorators/permissions.decorator';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import {
  ApiAutoResponse,
  ApiOperationSummary,
} from 'src/swagger/decorators/response.decorators';
import { ArticlePrefillsService } from './article-prefills.service';
import {
  ArticlePrefillResponseDto,
  CreateArticlePrefillDto,
  UpdateArticlePrefillDto,
} from './dto/article-prefill.dto';

@SetPermissions([PermissionEnum.PERM_CATALOG_ALL, PermissionEnum.PERM_ALL])
@UseGuards(RolesGuard)
@ApiTags('Article prefills')
@ApiBearerAuth()
@Controller('article-prefills')
export class ArticlePrefillsController {
  constructor(private readonly prefillsService: ArticlePrefillsService) {}

  @SetPermissions([PermissionEnum.PERM_CATALOG_READ])
  @ApiOperationSummary('List article prefills')
  @ApiAutoResponse({ type: ArticlePrefillResponseDto, isArray: true })
  @Get()
  findAll() {
    return this.prefillsService.findAll();
  }

  @SetPermissions([PermissionEnum.PERM_CATALOG_CREATE])
  @ApiOperationSummary('Create article prefill')
  @ApiAutoResponse({ type: ArticlePrefillResponseDto })
  @Post()
  create(@Body() dto: CreateArticlePrefillDto) {
    return this.prefillsService.create(dto);
  }

  @SetPermissions([PermissionEnum.PERM_CATALOG_UPDATE])
  @ApiOperationSummary('Update article prefill')
  @ApiAutoResponse({ type: ArticlePrefillResponseDto })
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateArticlePrefillDto) {
    return this.prefillsService.update(id, dto);
  }

  @SetPermissions([PermissionEnum.PERM_CATALOG_DELETE])
  @ApiOperationSummary('Delete article prefill')
  @ApiAutoResponse({ type: ArticlePrefillResponseDto })
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.prefillsService.remove(id);
  }
}
