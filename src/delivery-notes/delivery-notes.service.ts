import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { Prisma, Transfer } from '@prisma/client';
import { I18N_KEYS } from 'src/i18n/i18n.keys';
import { I18nService } from 'src/i18n/i18n.service';
import { LocationsRepository } from 'src/locations/locations.repository';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  formatDeliveryNoteNumber,
  toTransferLocation,
  toTransferResponse,
  transferInclude,
} from 'src/transfers/transfers.mapper';
import { PrismaServiceTransaction } from 'src/types/prisma-transaction';
import {
  CreateDeliveryNoteDto,
  DeliveryNoteQueryDto,
  DeliveryNoteResponseDto,
  UpdateDeliveryNoteDto,
} from './dto/delivery-note.dto';

const deliveryNoteInclude = {
  FromLocation: true,
  ToLocation: true,
  CreatedBy: { select: { name: true } },
  Transfers: {
    include: transferInclude,
    orderBy: [{ transferDate: 'asc' }, { createdAt: 'asc' }],
  },
} satisfies Prisma.DeliveryNoteInclude;

type DeliveryNoteWithDetails = Prisma.DeliveryNoteGetPayload<{
  include: typeof deliveryNoteInclude;
}>;

/** Arbitrary key: only one delivery note is created or changed at a time. */
const NUMBERING_LOCK_KEY = 142_2026;

@Injectable()
export class DeliveryNotesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly locationsRepository: LocationsRepository,
    private readonly i18nService: I18nService
  ) {}

  async findAll(
    query: DeliveryNoteQueryDto
  ): Promise<DeliveryNoteResponseDto[]> {
    const notes = await this.prisma.deliveryNote.findMany({
      where: buildDeliveryNoteWhere(query),
      include: deliveryNoteInclude,
      orderBy: [{ year: 'desc' }, { sequence: 'desc' }],
    });

    return notes.map(toDeliveryNoteResponse);
  }

  async findOne(id: string): Promise<DeliveryNoteResponseDto> {
    const note = await this.prisma.deliveryNote.findUnique({
      where: { id },
      include: deliveryNoteInclude,
    });

    if (!note) {
      throw this.error(
        I18N_KEYS.errors.delivery_notes.not_found,
        HttpStatus.NOT_FOUND
      );
    }

    return toDeliveryNoteResponse(note);
  }

  async create(
    dto: CreateDeliveryNoteDto,
    userId: string
  ): Promise<DeliveryNoteResponseDto> {
    const transferIds = Array.from(new Set(dto.transferIds));
    const issuedAt = new Date(dto.issuedAt);
    const year = getBelgradeYear(issuedAt);

    const note = await this.prisma.$transaction(async tx => {
      // Held until commit: keeps numbers without gaps or duplicates and stops
      // two notes from taking the same transfers.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(${NUMBERING_LOCK_KEY}::bigint)`;

      const transfers = await this.getFreeTransfers(transferIds, tx);
      const [{ fromLocationId, toLocationId }] = transfers;
      this.assertRoute(transfers, { fromLocationId, toLocationId });

      const last = await tx.deliveryNote.aggregate({
        where: { year },
        _max: { sequence: true },
      });

      return tx.deliveryNote.create({
        data: {
          year,
          sequence: (last._max.sequence ?? 0) + 1,
          issuedAt,
          issuePlace: dto.issuePlace ?? '',
          issuedBy: dto.issuedBy ?? '',
          receivedBy: dto.receivedBy ?? '',
          note: dto.note ?? '',
          fromLocationId,
          toLocationId,
          createdById: userId,
          Transfers: { connect: transferIds.map(id => ({ id })) },
        },
        include: deliveryNoteInclude,
      });
    });

    return toDeliveryNoteResponse(note);
  }

  async update(
    id: string,
    dto: UpdateDeliveryNoteDto
  ): Promise<DeliveryNoteResponseDto> {
    const removeIds = Array.from(new Set(dto.removeTransferIds ?? []));
    const addIds = Array.from(new Set(dto.addTransferIds ?? []));
    const issuedAt = dto.issuedAt ? new Date(dto.issuedAt) : undefined;

    const note = await this.prisma.$transaction(async tx => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(${NUMBERING_LOCK_KEY}::bigint)`;

      const existing = await tx.deliveryNote.findUnique({ where: { id } });

      if (!existing) {
        throw this.error(
          I18N_KEYS.errors.delivery_notes.not_found,
          HttpStatus.NOT_FOUND
        );
      }
      // The number contains the year.
      if (issuedAt && getBelgradeYear(issuedAt) !== existing.year) {
        throw this.error(
          I18N_KEYS.errors.delivery_notes.year_changed,
          HttpStatus.BAD_REQUEST,
          { year: String(existing.year) }
        );
      }

      if (removeIds.length > 0) {
        // A closed site must not get transfers without a delivery note.
        if (
          await this.locationsRepository.isAnyClosedWithLock(
            [existing.fromLocationId, existing.toLocationId],
            tx as PrismaServiceTransaction
          )
        ) {
          throw this.error(
            I18N_KEYS.errors.locations.closed,
            HttpStatus.CONFLICT
          );
        }
        await tx.transfer.updateMany({
          where: { id: { in: removeIds }, deliveryNoteId: id },
          data: { deliveryNoteId: null },
        });
      }
      if (addIds.length > 0) {
        this.assertRoute(await this.getFreeTransfers(addIds, tx), existing);
        await tx.transfer.updateMany({
          where: { id: { in: addIds } },
          data: { deliveryNoteId: id },
        });
      }
      if ((await tx.transfer.count({ where: { deliveryNoteId: id } })) === 0) {
        throw this.error(
          I18N_KEYS.errors.delivery_notes.items_required,
          HttpStatus.BAD_REQUEST
        );
      }

      return tx.deliveryNote.update({
        where: { id },
        // Missing values stay as they are.
        data: {
          issuedAt,
          issuePlace: dto.issuePlace ?? undefined,
          issuedBy: dto.issuedBy ?? undefined,
          receivedBy: dto.receivedBy ?? undefined,
          note: dto.note ?? undefined,
        },
        include: deliveryNoteInclude,
      });
    });

    return toDeliveryNoteResponse(note);
  }

  /** Locks the transfers, so that they cannot be discarded meanwhile. */
  private async getFreeTransfers(
    ids: string[],
    tx: Prisma.TransactionClient
  ): Promise<Transfer[]> {
    await tx.$queryRaw`
      SELECT id FROM transfers WHERE id IN (${Prisma.join(ids)})
      ORDER BY id FOR UPDATE`;

    const transfers = await tx.transfer.findMany({
      where: { id: { in: ids } },
    });

    if (transfers.length !== ids.length) {
      throw this.error(
        I18N_KEYS.errors.delivery_notes.transfers_not_found,
        HttpStatus.NOT_FOUND
      );
    }
    if (transfers.some(transfer => transfer.deliveryNoteId)) {
      throw this.error(
        I18N_KEYS.errors.delivery_notes.already_on_note,
        HttpStatus.CONFLICT
      );
    }

    return transfers;
  }

  private assertRoute(
    transfers: Transfer[],
    route: Pick<Transfer, 'fromLocationId' | 'toLocationId'>
  ): void {
    if (
      transfers.some(
        transfer =>
          transfer.fromLocationId !== route.fromLocationId ||
          transfer.toLocationId !== route.toLocationId
      )
    ) {
      throw this.error(
        I18N_KEYS.errors.delivery_notes.mixed_routes,
        HttpStatus.BAD_REQUEST
      );
    }
  }

  private error(
    key: string,
    status: HttpStatus,
    params?: Record<string, string>
  ): HttpException {
    return new HttpException(this.i18nService.t(key, params), status);
  }
}

/** Numbering follows the local calendar year, not UTC. */
export function getBelgradeYear(date: Date): number {
  return Number(
    new Intl.DateTimeFormat('en', {
      timeZone: 'Europe/Belgrade',
      year: 'numeric',
    }).format(date)
  );
}

export function buildDeliveryNoteWhere(
  query: DeliveryNoteQueryDto
): Prisma.DeliveryNoteWhereInput {
  const search = query.search ?? '';
  const contains = { contains: search, mode: 'insensitive' as const };
  const number = /^(\d{1,9})(?:\/(\d{4})?)?$/.exec(search);

  return {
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
      ...(search
        ? [
            {
              OR: [
                ...(number
                  ? [
                      {
                        sequence: Number(number[1]),
                        year: number[2] ? Number(number[2]) : undefined,
                      },
                    ]
                  : []),
                { issuedBy: contains },
                { receivedBy: contains },
                { note: contains },
                { FromLocation: { name: contains } },
                { ToLocation: { name: contains } },
                {
                  Transfers: {
                    some: {
                      OR: [
                        { Article: { name: contains } },
                        { Article: { code: contains } },
                        { Article: { modelNumber: contains } },
                        {
                          SerialNumbers: {
                            some: { SerialNumber: { serialNumber: contains } },
                          },
                        },
                      ],
                    },
                  },
                },
              ],
            },
          ]
        : []),
    ],
  };
}

function toDeliveryNoteResponse(
  note: DeliveryNoteWithDetails
): DeliveryNoteResponseDto {
  return {
    id: note.id,
    number: formatDeliveryNoteNumber(note),
    issuedAt: note.issuedAt,
    issuePlace: note.issuePlace,
    issuedBy: note.issuedBy,
    receivedBy: note.receivedBy,
    note: note.note,
    fromLocation: toTransferLocation(note.FromLocation),
    toLocation: toTransferLocation(note.ToLocation),
    createdBy: note.CreatedBy.name,
    transfers: note.Transfers.map(toTransferResponse),
  };
}
