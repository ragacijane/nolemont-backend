import { Location, Prisma } from '@prisma/client';
import { TransferLocationDto, TransferResponseDto } from './dto/transfer.dto';

export const transferInclude = {
  Article: { include: { Brand: true } },
  FromLocation: true,
  ToLocation: true,
  CreatedBy: { select: { name: true } },
  DeliveryNote: { select: { id: true, sequence: true, year: true } },
  SerialNumbers: {
    include: { SerialNumber: { select: { serialNumber: true } } },
  },
} satisfies Prisma.TransferInclude;

export type TransferWithDetails = Prisma.TransferGetPayload<{
  include: typeof transferInclude;
}>;

export const formatDeliveryNoteNumber = (note: {
  sequence: number;
  year: number;
}) => `${note.sequence}/${note.year}`;

export const toTransferLocation = (
  location: Location
): TransferLocationDto => ({
  id: location.id,
  name: location.name,
  address: location.address,
});

export function toTransferResponse(
  transfer: TransferWithDetails
): TransferResponseDto {
  const { Article: article, DeliveryNote: deliveryNote } = transfer;

  return {
    id: transfer.id,
    article: {
      id: article.id,
      code: article.code,
      name: article.name,
      brandName: article.Brand?.name ?? null,
      modelNumber: article.modelNumber,
      unit: article.unit,
    },
    fromLocation: toTransferLocation(transfer.FromLocation),
    toLocation: toTransferLocation(transfer.ToLocation),
    quantity: transfer.quantity,
    serialNumbers: transfer.SerialNumbers.map(
      item => item.SerialNumber.serialNumber
    ).sort(),
    transferDate: transfer.transferDate.toISOString().slice(0, 10),
    note: transfer.note,
    createdBy: transfer.CreatedBy.name,
    createdAt: transfer.createdAt,
    ...(deliveryNote
      ? {
          deliveryNote: {
            id: deliveryNote.id,
            number: formatDeliveryNoteNumber(deliveryNote),
          },
        }
      : {}),
  };
}
