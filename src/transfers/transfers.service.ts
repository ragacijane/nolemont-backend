import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { Prisma, Transfer } from '@prisma/client';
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
import { PrismaServiceTransaction } from 'src/types/prisma-transaction';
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

  /** Undoes a transfer: the pieces return to the source and it is deleted. */
  async discard(id: string): Promise<void> {
    await this.articlesRepository.executeTransaction(async tx => {
      const existing = await tx.transfer.findUnique({
        where: { id },
        select: { articleId: true },
      });

      if (!existing) {
        throw this.error(
          I18N_KEYS.errors.transfers.not_found,
          HttpStatus.NOT_FOUND
        );
      }

      // Transfers of one article run one after another, so everything read
      // after the lock stays true until the end.
      const article = await this.articlesRepository.lock(
        existing.articleId,
        tx
      );

      const transfer = await tx.transfer.findUnique({
        where: { id },
        include: { SerialNumbers: true },
      });

      if (!transfer) {
        throw this.error(
          I18N_KEYS.errors.transfers.not_found,
          HttpStatus.NOT_FOUND
        );
      }

      const { fromLocationId, toLocationId, quantity } = transfer;
      const serialNumberIds = transfer.SerialNumbers.map(
        item => item.serialNumberId
      );
      // The condition also covers a delivery note created at the same moment.
      // An error below brings the transfer back.
      const { count } = await tx.transfer.deleteMany({
        where: { id, deliveryNoteId: null },
      });

      if (count === 0) {
        throw this.error(
          I18N_KEYS.errors.transfers.on_delivery_note,
          HttpStatus.CONFLICT
        );
      }
      if (
        await this.locationsRepository.isAnyClosedWithLock(
          [fromLocationId, toLocationId],
          tx
        )
      ) {
        throw this.error(
          I18N_KEYS.errors.locations.closed,
          HttpStatus.CONFLICT
        );
      }
      if (await this.wasMovedAgain(article, transfer, serialNumberIds, tx)) {
        throw this.error(
          I18N_KEYS.errors.transfers.moved_again,
          HttpStatus.CONFLICT
        );
      }

      if (serialNumberIds.length > 0) {
        await this.articlesRepository.moveSerialNumbers(
          serialNumberIds,
          fromLocationId,
          tx
        );
      }
      await this.articlesRepository.changeStock(
        article.id,
        toLocationId,
        -quantity,
        tx
      );
      await this.articlesRepository.changeStock(
        article.id,
        fromLocationId,
        quantity,
        tx
      );
    });
  }

  private async wasMovedAgain(
    article: ArticleWithStock,
    transfer: Transfer,
    serialNumberIds: string[],
    tx: PrismaServiceTransaction
  ): Promise<boolean> {
    if (serialNumberIds.length === 0) {
      // Pieces without serial numbers are all the same, only the count matters.
      const available =
        article.Stock.find(item => item.locationId === transfer.toLocationId)
          ?.quantity ?? 0;

      return available < transfer.quantity;
    }

    const stillThere = article.SerialNumbers.filter(
      item =>
        serialNumberIds.includes(item.id) &&
        item.locationId === transfer.toLocationId
    ).length;

    if (stillThere < serialNumberIds.length) return true;

    // A piece can also leave and come back.
    const laterTransfers = await tx.transfer.count({
      where: {
        createdAt: { gt: transfer.createdAt },
        SerialNumbers: { some: { serialNumberId: { in: serialNumberIds } } },
      },
    });

    return laterTransfers > 0;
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
