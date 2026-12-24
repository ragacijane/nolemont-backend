import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { I18N_KEYS } from 'src/i18n/i18n.keys';
import { I18nService } from 'src/i18n/i18n.service';
import {
  isPrismaError,
  PRISMA_FOREIGN_KEY_CONSTRAINT_FAILED,
  PRISMA_RECORD_NOT_FOUND,
} from 'src/prisma/prisma-errors';
import { PrismaService } from 'src/prisma/prisma.service';
import { CatalogService } from './catalog.service';
import {
  ArticlePrefillResponseDto,
  CreateArticlePrefillDto,
  UpdateArticlePrefillDto,
} from './dto/article-prefill.dto';

const include = { Brand: true } satisfies Prisma.ArticlePrefillInclude;
type PrefillWithBrand = Prisma.ArticlePrefillGetPayload<{
  include: typeof include;
}>;

@Injectable()
export class ArticlePrefillsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly catalogService: CatalogService,
    private readonly i18nService: I18nService
  ) {}

  async findAll(): Promise<ArticlePrefillResponseDto[]> {
    const rows = await this.prisma.articlePrefill.findMany({
      include,
      orderBy: [{ Brand: { name: 'asc' } }, { modelNumber: 'asc' }],
    });

    return rows.map(toPrefillResponse);
  }

  async create(
    dto: CreateArticlePrefillDto
  ): Promise<ArticlePrefillResponseDto> {
    await this.catalogService.assertTypeInGroup(
      dto.toolTypeId,
      dto.toolGroupId
    );
    await this.assertUniqueModel(dto.brandId, dto.modelNumber);

    try {
      return toPrefillResponse(
        await this.prisma.articlePrefill.create({ data: dto, include })
      );
    } catch (error) {
      throw this.mapError(error);
    }
  }

  async update(
    id: string,
    dto: UpdateArticlePrefillDto
  ): Promise<ArticlePrefillResponseDto> {
    const current = await this.prisma.articlePrefill.findUnique({
      where: { id },
    });

    if (!current) throw this.notFound();

    await this.catalogService.assertTypeInGroup(
      dto.toolTypeId ?? current.toolTypeId,
      dto.toolGroupId ?? current.toolGroupId
    );
    await this.assertUniqueModel(
      dto.brandId ?? current.brandId,
      dto.modelNumber ?? current.modelNumber,
      id
    );

    try {
      return toPrefillResponse(
        await this.prisma.articlePrefill.update({
          where: { id },
          data: dto,
          include,
        })
      );
    } catch (error) {
      throw this.mapError(error);
    }
  }

  async remove(id: string): Promise<ArticlePrefillResponseDto> {
    try {
      return toPrefillResponse(
        await this.prisma.articlePrefill.delete({ where: { id }, include })
      );
    } catch (error) {
      throw this.mapError(error);
    }
  }

  private async assertUniqueModel(
    brandId: string | null,
    modelNumber: string,
    currentId?: string
  ): Promise<void> {
    const rows = await this.prisma.articlePrefill.findMany({
      where: { brandId },
      select: { id: true, modelNumber: true },
    });
    const normalized = modelNumber.toLowerCase();

    if (
      rows.some(
        row =>
          row.id !== currentId && row.modelNumber.toLowerCase() === normalized
      )
    ) {
      throw new HttpException(
        this.i18nService.t(I18N_KEYS.errors.catalog.already_exists),
        HttpStatus.CONFLICT
      );
    }
  }

  private mapError(error: unknown): unknown {
    if (isPrismaError(error, PRISMA_RECORD_NOT_FOUND)) return this.notFound();
    if (isPrismaError(error, PRISMA_FOREIGN_KEY_CONSTRAINT_FAILED)) {
      return new HttpException(
        this.i18nService.t(I18N_KEYS.errors.catalog.invalid_reference),
        HttpStatus.BAD_REQUEST
      );
    }
    return error;
  }

  private notFound(): HttpException {
    return new HttpException(
      this.i18nService.t(I18N_KEYS.errors.catalog.not_found),
      HttpStatus.NOT_FOUND
    );
  }
}

function toPrefillResponse(row: PrefillWithBrand): ArticlePrefillResponseDto {
  return {
    id: row.id,
    brandId: row.brandId ?? '',
    brandName: row.Brand?.name ?? '',
    name: row.name,
    modelNumber: row.modelNumber,
    catalogNumber: row.catalogNumber,
    categoryId: row.categoryId ?? '',
    powerSourceId: row.powerSourceId ?? '',
    toolGroupId: row.toolGroupId ?? '',
    toolTypeId: row.toolTypeId ?? '',
    impactTypeId: row.impactTypeId ?? '',
    serialNumberHint: row.serialNumberHint,
    imagePath: row.imagePath,
    status: row.status,
  };
}
