import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { PermissionEnum } from '@prisma/client';
import { SetPermissions } from 'src/auth/decorators/permissions.decorator';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { ApiUuidParam } from 'src/swagger/decorators/api-uuid-param.decorator';
import {
  ApiAutoResponse,
  ApiOperationSummary,
} from 'src/swagger/decorators/response.decorators';
import { ArticlesService } from './articles.service';
import {
  AddArticleStockDto,
  ArticlePageResponseDto,
  ArticleQueryDto,
  ArticleResponseDto,
  CreateArticleDto,
  UpdateArticleDto,
  UpdateSerialNumberDto,
} from './dto/article.dto';

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

@SetPermissions([PermissionEnum.PERM_ARTICLE_ALL, PermissionEnum.PERM_ALL])
@UseGuards(RolesGuard)
@ApiTags('Articles')
@ApiBearerAuth()
@Controller('articles')
export class ArticlesController {
  constructor(private readonly articlesService: ArticlesService) {}

  @SetPermissions([PermissionEnum.PERM_ARTICLE_READ])
  @ApiOperationSummary('List articles with stock and serial numbers')
  @ApiAutoResponse({ type: ArticlePageResponseDto })
  @Get()
  findPage(@Query() query: ArticleQueryDto) {
    return this.articlesService.findPage(query);
  }

  @SetPermissions([PermissionEnum.PERM_ARTICLE_READ])
  @ApiOperationSummary('Get article by id')
  @ApiAutoResponse({ type: ArticleResponseDto })
  @ApiUuidParam('id', 'Article UUID.')
  @Get(':id')
  findOne(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.articlesService.findOne(id);
  }

  @SetPermissions([PermissionEnum.PERM_ARTICLE_CREATE])
  @ApiOperationSummary(
    'Create article',
    'Its pieces enter the central warehouse. Returns 409 when the code or the brand and model already exist.'
  )
  @ApiAutoResponse({ type: ArticleResponseDto })
  @Post()
  create(@Body() dto: CreateArticleDto) {
    return this.articlesService.create(dto);
  }

  @SetPermissions([PermissionEnum.PERM_ARTICLE_CREATE])
  @ApiOperationSummary(
    'Add pieces of an existing article to the central warehouse',
    'Returns 409 when a serial number already exists on the article.'
  )
  @ApiAutoResponse({ type: ArticleResponseDto })
  @ApiUuidParam('id', 'Article UUID.')
  @Post(':id/stock')
  addStock(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: AddArticleStockDto
  ) {
    return this.articlesService.addStock(id, dto);
  }

  @SetPermissions([PermissionEnum.PERM_ARTICLE_UPDATE])
  @ApiOperationSummary('Update article details')
  @ApiAutoResponse({ type: ArticleResponseDto })
  @ApiUuidParam('id', 'Article UUID.')
  @Patch(':id')
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateArticleDto
  ) {
    return this.articlesService.update(id, dto);
  }

  @SetPermissions([PermissionEnum.PERM_ARTICLE_UPDATE])
  @ApiOperationSummary('Replace article image', 'JPG, PNG or WebP up to 5 MB.')
  @ApiAutoResponse({ type: ArticleResponseDto })
  @ApiUuidParam('id', 'Article UUID.')
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: MAX_IMAGE_SIZE } })
  )
  @Put(':id/image')
  updateImage(
    @Param('id', new ParseUUIDPipe()) id: string,
    @UploadedFile() file: any
  ) {
    return this.articlesService.updateImage(id, file);
  }

  @SetPermissions([PermissionEnum.PERM_ARTICLE_UPDATE])
  @ApiOperationSummary('Update one piece', 'Serial number, note or status.')
  @ApiAutoResponse({ type: ArticleResponseDto })
  @ApiUuidParam('id', 'Article UUID.')
  @ApiUuidParam('serialNumberId', 'Serial number UUID.')
  @Patch(':id/serial-numbers/:serialNumberId')
  updateSerialNumber(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('serialNumberId', new ParseUUIDPipe()) serialNumberId: string,
    @Body() dto: UpdateSerialNumberDto
  ) {
    return this.articlesService.updateSerialNumber(id, serialNumberId, dto);
  }

  @SetPermissions([PermissionEnum.PERM_ARTICLE_DELETE])
  @ApiOperationSummary(
    'Delete one piece',
    'Returns 409 when the piece was already transferred.'
  )
  @ApiAutoResponse({ type: ArticleResponseDto })
  @ApiUuidParam('id', 'Article UUID.')
  @ApiUuidParam('serialNumberId', 'Serial number UUID.')
  @Delete(':id/serial-numbers/:serialNumberId')
  removeSerialNumber(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('serialNumberId', new ParseUUIDPipe()) serialNumberId: string
  ) {
    return this.articlesService.removeSerialNumber(id, serialNumberId);
  }

  @SetPermissions([PermissionEnum.PERM_ARTICLE_DELETE])
  @ApiOperationSummary(
    'Delete article',
    'Returns 409 when the article has transfers.'
  )
  @ApiAutoResponse({ type: ArticleResponseDto })
  @ApiUuidParam('id', 'Article UUID.')
  @Delete(':id')
  remove(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.articlesService.remove(id);
  }
}
