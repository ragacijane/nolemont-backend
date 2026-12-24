import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { CatalogService } from 'src/catalog/catalog.service';
import { FilesService } from 'src/files/files.service';
import { I18N_KEYS } from 'src/i18n/i18n.keys';
import { I18nService } from 'src/i18n/i18n.service';
import { CENTRAL_WAREHOUSE_ID } from 'src/locations/locations.constants';
import {
  isPrismaError,
  PRISMA_FOREIGN_KEY_CONSTRAINT_FAILED,
  PRISMA_RECORD_NOT_FOUND,
  PRISMA_UNIQUE_CONSTRAINT_FAILED,
} from 'src/prisma/prisma-errors';
import { PrismaServiceTransaction } from 'src/types/prisma-transaction';
import { ArticlesRepository, ArticleWithStock } from './articles.repository';
import {
  AddArticleStockDto,
  ArticlePageResponseDto,
  ArticleQueryDto,
  ArticleResponseDto,
  CreateArticleDto,
  UpdateArticleDto,
  UpdateSerialNumberDto,
} from './dto/article.dto';

const IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

type UploadedImage = {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
};

@Injectable()
export class ArticlesService {
  constructor(
    private readonly repository: ArticlesRepository,
    private readonly catalogService: CatalogService,
    private readonly filesService: FilesService,
    private readonly i18nService: I18nService
  ) {}

  async findPage(query: ArticleQueryDto): Promise<ArticlePageResponseDto> {
    const page = await this.repository.findPage(query);

    return { ...page, items: page.items.map(toArticleResponse) };
  }

  async findOne(id: string): Promise<ArticleResponseDto> {
    return toArticleResponse(await this.getExisting(id));
  }

  /** New pieces always enter the central warehouse; they leave it by transfer. */
  async create(dto: CreateArticleDto): Promise<ArticleResponseDto> {
    const { serialNumbers, quantity, serialTracked, code, ...details } = dto;
    const pieces = this.readPieces(serialTracked, { serialNumbers, quantity });

    await this.catalogService.assertTypeInGroup(
      details.toolTypeId,
      details.toolGroupId
    );
    await this.assertUniqueModel(details.brandId, details.modelNumber);

    try {
      return await this.repository.executeTransaction(async tx => {
        const article = await this.repository.create(
          {
            code,
            serialTracked,
            name: details.name,
            categoryId: details.categoryId,
            ...toArticleData(details),
          },
          tx
        );

        return this.addPieces(article.id, pieces, tx);
      });
    } catch (error) {
      throw this.mapWriteError(error);
    }
  }

  async addStock(
    id: string,
    dto: AddArticleStockDto
  ): Promise<ArticleResponseDto> {
    try {
      return await this.repository.executeTransaction(async tx => {
        const article = await this.repository.lock(id, tx);
        const pieces = this.readPieces(article.serialTracked, dto);

        this.assertNewSerialNumbers(
          pieces.serialNumbers,
          article.SerialNumbers.map(item => item.serialNumber)
        );

        return this.addPieces(id, pieces, tx);
      });
    } catch (error) {
      throw this.mapWriteError(error);
    }
  }

  async update(id: string, dto: UpdateArticleDto): Promise<ArticleResponseDto> {
    const current = await this.getExisting(id);
    const merged = { ...current, ...toArticleData(dto) };

    await this.catalogService.assertTypeInGroup(
      merged.toolTypeId,
      merged.toolGroupId
    );
    await this.assertUniqueModel(merged.brandId, merged.modelNumber, id);

    try {
      return toArticleResponse(
        await this.repository.update(id, toArticleData(dto))
      );
    } catch (error) {
      throw this.mapWriteError(error);
    }
  }

  async updateImage(
    id: string,
    file?: UploadedImage
  ): Promise<ArticleResponseDto> {
    if (!file || !IMAGE_MIME_TYPES.includes(file.mimetype)) {
      throw this.error(
        I18N_KEYS.errors.articles.invalid_image,
        HttpStatus.BAD_REQUEST
      );
    }

    const current = await this.getExisting(id);
    const saved = await this.filesService.saveFile(file);
    const updated = await this.repository.update(id, { imageFileId: saved.id });

    if (current.imageFileId) {
      // The new image is already in place; a leftover file is harmless.
      await this.filesService
        .deleteFile(current.imageFileId)
        .catch(() => undefined);
    }

    return toArticleResponse(updated);
  }

  async updateSerialNumber(
    articleId: string,
    serialNumberId: string,
    dto: UpdateSerialNumberDto
  ): Promise<ArticleResponseDto> {
    try {
      return await this.repository.executeTransaction(async tx => {
        const article = await this.repository.lock(articleId, tx);
        this.assertOwnSerialNumber(article, serialNumberId);

        if (dto.serialNumber !== undefined) {
          this.assertNewSerialNumbers(
            [dto.serialNumber],
            article.SerialNumbers.filter(
              item => item.id !== serialNumberId
            ).map(item => item.serialNumber)
          );
        }

        await this.repository.updateSerialNumber(
          serialNumberId,
          {
            serialNumber: dto.serialNumber,
            note: dto.note,
            status: dto.status,
          },
          tx
        );

        return this.reload(articleId, tx);
      });
    } catch (error) {
      throw this.mapWriteError(error);
    }
  }

  /** Only for pieces entered by mistake: a moved piece has history. */
  async removeSerialNumber(
    articleId: string,
    serialNumberId: string
  ): Promise<ArticleResponseDto> {
    try {
      return await this.repository.executeTransaction(async tx => {
        const article = await this.repository.lock(articleId, tx);
        this.assertOwnSerialNumber(article, serialNumberId);

        const piece = await this.repository.getSerialNumber(serialNumberId, tx);

        if (!piece || piece._count.Transfers > 0) {
          throw this.error(
            I18N_KEYS.errors.articles.has_transfers,
            HttpStatus.CONFLICT
          );
        }

        await this.repository.deleteSerialNumber(serialNumberId, tx);
        await this.repository.changeStock(articleId, piece.locationId, -1, tx);

        return this.reload(articleId, tx);
      });
    } catch (error) {
      throw this.mapWriteError(error);
    }
  }

  async remove(id: string): Promise<ArticleResponseDto> {
    await this.getExisting(id);

    if ((await this.repository.countTransfers(id)) > 0) {
      throw this.error(
        I18N_KEYS.errors.articles.has_transfers,
        HttpStatus.CONFLICT
      );
    }

    try {
      return toArticleResponse(await this.repository.delete(id));
    } catch (error) {
      if (isPrismaError(error, PRISMA_FOREIGN_KEY_CONSTRAINT_FAILED)) {
        throw this.error(
          I18N_KEYS.errors.articles.has_transfers,
          HttpStatus.CONFLICT
        );
      }
      throw error;
    }
  }

  private async addPieces(
    articleId: string,
    pieces: { serialNumbers: string[]; quantity: number },
    tx: PrismaServiceTransaction
  ): Promise<ArticleResponseDto> {
    if (pieces.serialNumbers.length > 0) {
      await this.repository.addSerialNumbers(
        articleId,
        pieces.serialNumbers,
        tx
      );
    }
    await this.repository.changeStock(
      articleId,
      CENTRAL_WAREHOUSE_ID,
      pieces.quantity,
      tx
    );

    return this.reload(articleId, tx);
  }

  /** The quantity of a serial tracked article is the number of serial numbers. */
  private readPieces(serialTracked: boolean, dto: AddArticleStockDto) {
    if (!serialTracked) {
      if (!dto.quantity) {
        throw this.error(
          I18N_KEYS.errors.articles.quantity_required,
          HttpStatus.BAD_REQUEST
        );
      }
      return { serialNumbers: [], quantity: dto.quantity };
    }

    const serialNumbers = (dto.serialNumbers ?? [])
      .map(item => item.trim())
      .filter(Boolean);

    if (serialNumbers.length === 0) {
      throw this.error(
        I18N_KEYS.errors.articles.serial_numbers_required,
        HttpStatus.BAD_REQUEST
      );
    }

    this.assertNewSerialNumbers(serialNumbers, []);

    return { serialNumbers, quantity: serialNumbers.length };
  }

  private assertNewSerialNumbers(added: string[], existing: string[]): void {
    const seen = new Set(existing.map(item => item.toLowerCase()));

    for (const serialNumber of added) {
      const key = serialNumber.toLowerCase();

      if (seen.has(key)) {
        throw this.error(
          I18N_KEYS.errors.articles.serial_number_exists,
          HttpStatus.CONFLICT,
          { serialNumber }
        );
      }
      seen.add(key);
    }
  }

  private assertOwnSerialNumber(
    article: ArticleWithStock,
    serialNumberId: string
  ): void {
    if (!article.SerialNumbers.some(item => item.id === serialNumberId)) {
      throw this.error(
        I18N_KEYS.errors.articles.serial_number_not_found,
        HttpStatus.NOT_FOUND
      );
    }
  }

  /** The same brand and model is one article; new pieces are added to it. */
  private async assertUniqueModel(
    brandId?: string | null,
    modelNumber?: string | null,
    currentId?: string
  ): Promise<void> {
    if (!brandId || !modelNumber) return;

    const normalized = modelNumber.toLowerCase();
    const existing = (await this.repository.getModelsOfBrand(brandId)).find(
      item =>
        item.id !== currentId && item.modelNumber?.toLowerCase() === normalized
    );

    if (existing) {
      throw this.error(
        I18N_KEYS.errors.articles.model_exists,
        HttpStatus.CONFLICT,
        { code: existing.code }
      );
    }
  }

  private async reload(
    id: string,
    tx: PrismaServiceTransaction
  ): Promise<ArticleResponseDto> {
    const article = await this.repository.getById(id, tx);

    if (!article) throw this.notFound();

    return toArticleResponse(article);
  }

  private async getExisting(id: string): Promise<ArticleWithStock> {
    const article = await this.repository.getById(id);

    if (!article) throw this.notFound();

    return article;
  }

  private mapWriteError(error: unknown): unknown {
    if (isPrismaError(error, PRISMA_RECORD_NOT_FOUND)) return this.notFound();
    if (isPrismaError(error, PRISMA_UNIQUE_CONSTRAINT_FAILED)) {
      return this.error(
        I18N_KEYS.errors.articles.already_exists,
        HttpStatus.CONFLICT
      );
    }
    if (isPrismaError(error, PRISMA_FOREIGN_KEY_CONSTRAINT_FAILED)) {
      return this.error(
        I18N_KEYS.errors.catalog.invalid_reference,
        HttpStatus.BAD_REQUEST
      );
    }
    return error;
  }

  private notFound(): HttpException {
    return this.error(
      I18N_KEYS.errors.articles.not_found,
      HttpStatus.NOT_FOUND
    );
  }

  private error(
    key: string,
    status: HttpStatus,
    args?: Record<string, unknown>
  ): HttpException {
    return new HttpException(this.i18nService.t(key, args), status);
  }
}

/** Keeps only the sent fields; an empty optional reference is stored as null. */
function toArticleData(dto: UpdateArticleDto) {
  const orNull = (value?: string | null) =>
    value === undefined ? undefined : value || null;
  const data = {
    name: dto.name,
    categoryId: dto.categoryId,
    unit: dto.unit || undefined,
    brandId: orNull(dto.brandId),
    modelNumber: orNull(dto.modelNumber),
    catalogNumber: orNull(dto.catalogNumber),
    description: orNull(dto.description),
    toolGroupId: orNull(dto.toolGroupId),
    toolTypeId: orNull(dto.toolTypeId),
    impactTypeId: orNull(dto.impactTypeId),
    powerSourceId: orNull(dto.powerSourceId),
    imagePath: dto.imagePath ?? undefined,
    vendor: dto.vendor ?? undefined,
    invoiceNumber: dto.invoiceNumber ?? undefined,
    purchaseDate:
      dto.purchaseDate === undefined
        ? undefined
        : dto.purchaseDate
          ? new Date(dto.purchaseDate)
          : null,
  };

  return Object.fromEntries(
    Object.entries(data).filter(([, value]) => value !== undefined)
  ) as Partial<Prisma.ArticleUncheckedCreateInput>;
}

export function toArticleResponse(
  article: ArticleWithStock
): ArticleResponseDto {
  return {
    id: article.id,
    code: article.code,
    name: article.name,
    serialTracked: article.serialTracked,
    unit: article.unit,
    brandId: article.brandId,
    brandName: article.Brand?.name ?? null,
    modelNumber: article.modelNumber,
    catalogNumber: article.catalogNumber,
    description: article.description,
    categoryId: article.categoryId,
    toolGroupId: article.toolGroupId,
    toolTypeId: article.toolTypeId,
    impactTypeId: article.impactTypeId,
    powerSourceId: article.powerSourceId,
    imagePath: article.imagePath,
    imageFileId: article.imageFileId,
    purchaseDate: article.purchaseDate?.toISOString().slice(0, 10) ?? null,
    vendor: article.vendor,
    invoiceNumber: article.invoiceNumber,
    stock: article.Stock.map(({ locationId, quantity }) => ({
      locationId,
      quantity,
    })),
    serialNumbers: article.SerialNumbers.map(item => ({
      id: item.id,
      serialNumber: item.serialNumber,
      note: item.note,
      status: item.status,
      locationId: item.locationId,
    })),
    createdAt: article.createdAt,
    updatedAt: article.updatedAt,
  };
}
