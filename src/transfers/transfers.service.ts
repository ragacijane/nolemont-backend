import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  ArticlesRepository,
  ArticleWithStock,
} from 'src/articles/articles.repository';
import { I18N_KEYS } from 'src/i18n/i18n.keys';
import { I18nService } from 'src/i18n/i18n.service';
import { LocationsRepository } from 'src/locations/locations.repository';
import {
  isPrismaError,
  PRISMA_FOREIGN_KEY_CONSTRAINT_FAILED,
  PRISMA_RECORD_NOT_FOUND,
} from 'src/prisma/prisma-errors';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  CreateTransferDto,
  TransferQueryDto,
  TransferResponseDto,
} from './dto/transfer.dto';
import { toTransferResponse, transferInclude } from './transfers.mapper';

@Injectable()
export class TransfersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly articlesRepository: ArticlesRepository,
    private readonly locationsRepository: LocationsRepository,
    private readonly i18nService: I18nService
  ) {}

  async findAll(query: TransferQueryDto): Promise<TransferResponseDto[]> {
    const transfers = await this.prisma.transfer.findMany({
      where: buildTransferWhere(query),
      include: transferInclude,
      orderBy: [{ transferDate: 'desc' }, { createdAt: 'desc' }],
    });

    return transfers.map(toTransferResponse);
  }

  async create(
    dto: CreateTransferDto,
    userId: string
  ): Promise<TransferResponseDto> {
    if (dto.fromLocationId === dto.toLocationId) {
      throw this.error(
        I18N_KEYS.errors.transfers.same_location,
        HttpStatus.BAD_REQUEST
      );
    }

    try {
      return await this.articlesRepository.executeTransaction(async tx => {
        // The lock makes the stock check below safe against parallel transfers.
        const article = await this.articlesRepository.lock(dto.articleId, tx);
        const { quantity, serialNumberIds } = this.readPieces(article, dto);

        if (
          await this.locationsRepository.isClosedWithLock(dto.toLocationId, tx)
        ) {
          throw this.error(
            I18N_KEYS.errors.transfers.destination_closed,
            HttpStatus.CONFLICT
          );
        }

        if (serialNumberIds.length > 0) {
          await this.articlesRepository.moveSerialNumbers(
            serialNumberIds,
            dto.toLocationId,
            tx
          );
        }
        await this.articlesRepository.changeStock(
          article.id,
          dto.fromLocationId,
          -quantity,
          tx
        );
        await this.articlesRepository.changeStock(
          article.id,
          dto.toLocationId,
          quantity,
          tx
        );

        return toTransferResponse(
          await tx.transfer.create({
            data: {
              articleId: article.id,
              fromLocationId: dto.fromLocationId,
              toLocationId: dto.toLocationId,
              quantity,
              transferDate: new Date(dto.transferDate),
              note: dto.note ?? '',
              createdById: userId,
              SerialNumbers: {
                create: serialNumberIds.map(serialNumberId => ({
                  serialNumberId,
                })),
              },
            },
            include: transferInclude,
          })
        );
      });
    } catch (error) {
      if (
        isPrismaError(error, PRISMA_RECORD_NOT_FOUND) ||
        isPrismaError(error, PRISMA_FOREIGN_KEY_CONSTRAINT_FAILED)
      ) {
        throw this.error(
          I18N_KEYS.errors.transfers.article_or_location_not_found,
          HttpStatus.NOT_FOUND
        );
      }
      throw error;
    }
  }

  private readPieces(article: ArticleWithStock, dto: CreateTransferDto) {
    if (article.serialTracked) {
      const serialNumberIds = Array.from(new Set(dto.serialNumberIds ?? []));

      if (serialNumberIds.length === 0) {
        throw this.error(
          I18N_KEYS.errors.transfers.pieces_required,
          HttpStatus.BAD_REQUEST
        );
      }

      const available = new Set(
        article.SerialNumbers.filter(
          item => item.locationId === dto.fromLocationId
        ).map(item => item.id)
      );

      if (!serialNumberIds.every(id => available.has(id))) {
        throw this.error(
          I18N_KEYS.errors.transfers.not_enough_stock,
          HttpStatus.CONFLICT
        );
      }

      return { serialNumberIds, quantity: serialNumberIds.length };
    }

    if (!dto.quantity) {
      throw this.error(
        I18N_KEYS.errors.transfers.pieces_required,
        HttpStatus.BAD_REQUEST
      );
    }

    const available =
      article.Stock.find(item => item.locationId === dto.fromLocationId)
        ?.quantity ?? 0;

    if (available < dto.quantity) {
      throw this.error(
        I18N_KEYS.errors.transfers.not_enough_stock,
        HttpStatus.CONFLICT
      );
    }

    return { serialNumberIds: [], quantity: dto.quantity };
  }

  private error(key: string, status: HttpStatus): HttpException {
    return new HttpException(this.i18nService.t(key), status);
  }
}

export function buildTransferWhere(
  query: TransferQueryDto
): Prisma.TransferWhereInput {
  const words = query.search?.split(/\s+/).filter(Boolean) ?? [];

  return {
    articleId: query.articleId || undefined,
    ...(query.hasDeliveryNote
      ? {
          deliveryNoteId:
            query.hasDeliveryNote === 'true' ? { not: null } : null,
        }
      : {}),
    transferDate: {
      gte: query.dateFrom ? new Date(query.dateFrom) : undefined,
      lte: query.dateTo ? new Date(query.dateTo) : undefined,
    },
    AND: [
      ...(query.locationId
        ? [
            {
              OR: [
                { fromLocationId: query.locationId },
                { toLocationId: query.locationId },
              ],
            },
          ]
        : []),
      ...words.map(word => {
        const contains = { contains: word, mode: 'insensitive' as const };

        return {
          OR: [
            { note: contains },
            { Article: { name: contains } },
            { Article: { code: contains } },
            { Article: { modelNumber: contains } },
            { Article: { Brand: { name: contains } } },
            {
              SerialNumbers: {
                some: { SerialNumber: { serialNumber: contains } },
              },
            },
          ],
        };
      }),
    ],
  };
}
