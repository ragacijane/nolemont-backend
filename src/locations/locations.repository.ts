import { Injectable } from '@nestjs/common';
import { Location, Prisma } from '@prisma/client';
import { BaseRepository } from 'src/base-classes/base-repository/base-repository';
import { PrismaService } from 'src/prisma/prisma.service';
import { PrismaServiceTransaction } from 'src/types/prisma-transaction';

@Injectable()
export class LocationsRepository extends BaseRepository {
  constructor(prisma: PrismaService) {
    super(prisma);
  }

  async createLocation(
    data: Prisma.LocationCreateInput,
    tx: PrismaServiceTransaction = this.prisma
  ): Promise<Location> {
    return tx.location.create({ data });
  }

  async getLocations(
    tx: PrismaServiceTransaction = this.prisma
  ): Promise<Location[]> {
    return tx.location.findMany({ orderBy: { name: 'asc' } });
  }

  async getLocationById(
    id: string,
    tx: PrismaServiceTransaction = this.prisma
  ): Promise<Location | null> {
    return tx.location.findUnique({ where: { id } });
  }

  async updateLocationById(
    id: string,
    data: Prisma.LocationUpdateInput,
    tx: PrismaServiceTransaction = this.prisma
  ): Promise<Location> {
    return tx.location.update({ where: { id }, data });
  }

  async deleteLocationById(
    id: string,
    tx: PrismaServiceTransaction = this.prisma
  ): Promise<Location> {
    return tx.location.delete({ where: { id } });
  }

  /**
   * Keeps the location from being closed until the transaction ends, so a
   * parallel transfer cannot bring tools to a site that is just being closed.
   */
  async isClosedWithLock(
    id: string,
    tx: PrismaServiceTransaction
  ): Promise<boolean> {
    const rows = await tx.$queryRaw<{ closed: boolean }[]>`
      SELECT closed_at IS NOT NULL AS closed
      FROM locations WHERE id = ${id} FOR SHARE`;

    return rows[0]?.closed ?? false;
  }

  async isAnyClosedWithLock(
    ids: string[],
    tx: PrismaServiceTransaction
  ): Promise<boolean> {
    for (const id of ids) {
      if (await this.isClosedWithLock(id, tx)) return true;
    }

    return false;
  }

  /** What still has to be resolved before the location can be closed. */
  async countClosingBlockers(
    id: string,
    tx: PrismaServiceTransaction = this.prisma
  ): Promise<{ tools: number; transfersWithoutNote: number }> {
    const stock = await tx.articleStock.aggregate({
      where: { locationId: id },
      _sum: { quantity: true },
    });
    const transfersWithoutNote = await tx.transfer.count({
      where: {
        deliveryNoteId: null,
        OR: [{ fromLocationId: id }, { toLocationId: id }],
      },
    });

    return { tools: stock._sum.quantity ?? 0, transfersWithoutNote };
  }

  async countLocationReferences(
    id: string,
    tx: PrismaServiceTransaction = this.prisma
  ): Promise<number> {
    const [stock, serialNumbers, transfers, prefills] = await Promise.all([
      tx.articleStock.count({ where: { locationId: id } }),
      tx.articleSerialNumber.count({ where: { locationId: id } }),
      tx.transfer.count({
        where: { OR: [{ fromLocationId: id }, { toLocationId: id }] },
      }),
      tx.articlePrefill.count({ where: { defaultLocationId: id } }),
    ]);

    return stock + serialNumbers + transfers + prefills;
  }
}
