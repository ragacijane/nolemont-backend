import { Injectable } from '@nestjs/common';
import { Prisma, SerialNumberStatus } from '@prisma/client';
import { BaseRepository } from 'src/base-classes/base-repository/base-repository';
import { CENTRAL_WAREHOUSE_ID } from 'src/locations/locations.constants';
import { PrismaService } from 'src/prisma/prisma.service';
import { PrismaServiceTransaction } from 'src/types/prisma-transaction';
import {
  ArticleAvailability,
  ArticleQueryDto,
  ArticleSort,
} from './dto/article.dto';

export const articleInclude = {
  Brand: true,
  Stock: {
    where: { quantity: { gt: 0 } },
    orderBy: { quantity: 'desc' },
  },
  SerialNumbers: { orderBy: { serialNumber: 'asc' } },
} satisfies Prisma.ArticleInclude;

export type ArticleWithStock = Prisma.ArticleGetPayload<{
  include: typeof articleInclude;
}>;

const ORDER_BY: Record<ArticleSort, Prisma.ArticleOrderByWithRelationInput> = {
  [ArticleSort.PURCHASE_DATE_DESC]: {
    purchaseDate: { sort: 'desc', nulls: 'last' },
  },
  [ArticleSort.PURCHASE_DATE_ASC]: {
    purchaseDate: { sort: 'asc', nulls: 'last' },
  },
  [ArticleSort.NAME_ASC]: { name: 'asc' },
  [ArticleSort.NAME_DESC]: { name: 'desc' },
};

const AVAILABILITY_WHERE: Record<
  ArticleAvailability,
  Prisma.ArticleWhereInput
> = {
  [ArticleAvailability.AVAILABLE]: {
    OR: [
      {
        SerialNumbers: {
          some: {
            status: SerialNumberStatus.AVAILABLE,
            locationId: CENTRAL_WAREHOUSE_ID,
          },
        },
      },
      {
        serialTracked: false,
        Stock: {
          some: { locationId: CENTRAL_WAREHOUSE_ID, quantity: { gt: 0 } },
        },
      },
    ],
  },
  [ArticleAvailability.IN_USE]: {
    OR: [
      {
        SerialNumbers: {
          some: {
            status: SerialNumberStatus.AVAILABLE,
            locationId: { not: CENTRAL_WAREHOUSE_ID },
          },
        },
      },
      {
        serialTracked: false,
        Stock: {
          some: {
            locationId: { not: CENTRAL_WAREHOUSE_ID },
            quantity: { gt: 0 },
          },
        },
      },
    ],
  },
  [ArticleAvailability.MAINTENANCE]: {
    SerialNumbers: { some: { status: SerialNumberStatus.MAINTENANCE } },
  },
  [ArticleAvailability.RESERVED]: {
    SerialNumbers: { some: { status: SerialNumberStatus.RESERVED } },
  },
};

@Injectable()
export class ArticlesRepository extends BaseRepository {
  constructor(prisma: PrismaService) {
    super(prisma);
  }

  async findPage(query: ArticleQueryDto) {
    const where = buildArticleWhere(query);
    const [items, total, totalAll] = await Promise.all([
      this.prisma.article.findMany({
        where,
        include: articleInclude,
        orderBy: [
          ORDER_BY[query.sortBy ?? ArticleSort.PURCHASE_DATE_DESC],
          { code: 'asc' },
        ],
        ...(query.pageSize
          ? { skip: (query.page ?? 0) * query.pageSize, take: query.pageSize }
          : {}),
      }),
      this.prisma.article.count({ where }),
      this.prisma.article.count(),
    ]);

    return { items, total, totalAll };
  }

  async getById(
    id: string,
    tx: PrismaServiceTransaction = this.prisma
  ): Promise<ArticleWithStock | null> {
    return tx.article.findUnique({ where: { id }, include: articleInclude });
  }

  async getModelsOfBrand(brandId: string) {
    return this.prisma.article.findMany({
      where: { brandId },
      select: { id: true, code: true, modelNumber: true },
    });
  }

  async create(
    data: Prisma.ArticleUncheckedCreateInput,
    tx: PrismaServiceTransaction = this.prisma
  ) {
    return tx.article.create({ data });
  }

  async update(
    id: string,
    data: Prisma.ArticleUncheckedUpdateInput,
    tx: PrismaServiceTransaction = this.prisma
  ) {
    return tx.article.update({ where: { id }, data, include: articleInclude });
  }

  async delete(id: string) {
    return this.prisma.article.delete({
      where: { id },
      include: articleInclude,
    });
  }

  async countTransfers(id: string): Promise<number> {
    return this.prisma.transfer.count({ where: { articleId: id } });
  }

  /**
   * Locks the article row until the transaction ends, so stock changes of one
   * article run one after another. Throws P2025 when the article is missing.
   */
  async lock(id: string, tx: PrismaServiceTransaction) {
    return tx.article.update({
      where: { id },
      data: { updatedAt: new Date() },
      include: articleInclude,
    });
  }

  async addSerialNumbers(
    articleId: string,
    serialNumbers: string[],
    tx: PrismaServiceTransaction
  ) {
    await tx.articleSerialNumber.createMany({
      data: serialNumbers.map(serialNumber => ({
        articleId,
        serialNumber,
        locationId: CENTRAL_WAREHOUSE_ID,
      })),
    });
  }

  async getSerialNumber(id: string, tx: PrismaServiceTransaction) {
    return tx.articleSerialNumber.findUnique({
      where: { id },
      include: { _count: { select: { Transfers: true } } },
    });
  }

  async updateSerialNumber(
    id: string,
    data: Prisma.ArticleSerialNumberUncheckedUpdateInput,
    tx: PrismaServiceTransaction
  ) {
    await tx.articleSerialNumber.update({ where: { id }, data });
  }

  async deleteSerialNumber(id: string, tx: PrismaServiceTransaction) {
    await tx.articleSerialNumber.delete({ where: { id } });
  }

  async moveSerialNumbers(
    ids: string[],
    locationId: string,
    tx: PrismaServiceTransaction
  ) {
    await tx.articleSerialNumber.updateMany({
      where: { id: { in: ids } },
      data: { locationId },
    });
  }

  /** Adds (or with a negative amount removes) pieces at one location. */
  async changeStock(
    articleId: string,
    locationId: string,
    amount: number,
    tx: PrismaServiceTransaction
  ) {
    if (amount > 0) {
      await tx.articleStock.upsert({
        where: { articleId_locationId: { articleId, locationId } },
        create: { articleId, locationId, quantity: amount },
        update: { quantity: { increment: amount } },
      });
      return;
    }

    // Not an upsert: Postgres checks quantity >= 0 on the new row even when an
    // existing one is updated instead.
    await tx.articleStock.update({
      where: { articleId_locationId: { articleId, locationId } },
      data: { quantity: { increment: amount } },
    });
    // An empty row would keep the location "in use" and block its deletion.
    await tx.articleStock.deleteMany({
      where: { articleId, locationId, quantity: 0 },
    });
  }
}

export function buildArticleWhere(
  query: ArticleQueryDto
): Prisma.ArticleWhereInput {
  const words = query.search?.split(/\s+/).filter(Boolean) ?? [];
  const and: Prisma.ArticleWhereInput[] = words.map(word => {
    const contains = { contains: word, mode: 'insensitive' as const };

    return {
      OR: [
        { name: contains },
        { code: contains },
        { modelNumber: contains },
        { catalogNumber: contains },
        { invoiceNumber: contains },
        { Brand: { name: contains } },
        { SerialNumbers: { some: { serialNumber: contains } } },
      ],
    };
  });

  if (query.locationId) {
    and.push({
      Stock: { some: { locationId: query.locationId, quantity: { gt: 0 } } },
    });
  }
  if (query.status) {
    and.push(AVAILABILITY_WHERE[query.status]);
  }

  return {
    // An empty query value means "no filter".
    categoryId: query.categoryId || undefined,
    brandId: query.brandId || undefined,
    powerSourceId: query.powerSourceId || undefined,
    toolGroupId: query.toolGroupId || undefined,
    toolTypeId: query.toolTypeId || undefined,
    impactTypeId: query.impactTypeId || undefined,
    AND: and,
  };
}
