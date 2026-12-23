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
