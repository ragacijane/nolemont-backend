import { HttpStatus } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { I18nService } from 'src/i18n/i18n.service';
import { CreateTransferDto } from './dto/transfer.dto';
import { buildTransferWhere, TransfersService } from './transfers.service';

const WAREHOUSE = { id: 'warehouse', name: 'Centralni magacin', address: '' };
const SITE = { id: 'site', name: 'TI_Boysen', address: '' };

const dto = (
  overrides: Partial<CreateTransferDto> = {}
): CreateTransferDto => ({
  articleId: 'article',
  fromLocationId: WAREHOUSE.id,
  toLocationId: SITE.id,
  serialNumberIds: ['s1'],
  transferDate: '2026-12-23',
  ...overrides,
});

describe('TransfersService', () => {
  let service: TransfersService;
  let articles: Record<string, jest.Mock>;
  let locations: Record<string, jest.Mock>;
  let tx: { transfer: Record<string, jest.Mock> };

  beforeEach(() => {
    tx = {
      transfer: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'transfer',
          articleId: 'article',
          fromLocationId: WAREHOUSE.id,
          toLocationId: SITE.id,
          quantity: 1,
          createdAt: new Date('2026-12-23'),
          SerialNumbers: [{ serialNumberId: 's3' }],
        }),
        deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
        count: jest.fn().mockResolvedValue(0),
        create: jest.fn().mockResolvedValue({
          id: 'transfer',
          Article: { id: 'article', Brand: null },
          FromLocation: WAREHOUSE,
          ToLocation: SITE,
          CreatedBy: { name: 'Luka' },
          DeliveryNote: null,
          SerialNumbers: [{ SerialNumber: { serialNumber: 'SN-1' } }],
          transferDate: new Date('2026-12-23'),
        }),
      },
    };
    articles = {
      executeTransaction: jest.fn(callback => callback(tx)),
      lock: jest.fn().mockResolvedValue({
        id: 'article',
        serialTracked: true,
        Stock: [{ locationId: WAREHOUSE.id, quantity: 2 }],
        SerialNumbers: [
          { id: 's1', locationId: WAREHOUSE.id },
          { id: 's2', locationId: WAREHOUSE.id },
          { id: 's3', locationId: SITE.id },
        ],
      }),
      moveSerialNumbers: jest.fn(),
      changeStock: jest.fn(),
    };
    locations = {
      isClosedWithLock: jest.fn().mockResolvedValue(false),
      isAnyClosedWithLock: jest.fn().mockResolvedValue(false),
    };
    service = new TransfersService(
      {} as any,
      articles as any,
      locations as any,
      new I18nService()
    );
  });

  it('should move exactly the selected pieces', async () => {
    const result = await service.create(dto(), 'user');

    expect(articles.moveSerialNumbers).toHaveBeenCalledWith(
      ['s1'],
      SITE.id,
      tx
    );
    expect(articles.changeStock.mock.calls).toEqual([
      ['article', WAREHOUSE.id, -1, tx],
      ['article', SITE.id, 1, tx],
    ]);
    expect(result).toMatchObject({
      serialNumbers: ['SN-1'],
      transferDate: '2026-12-23',
      createdBy: 'Luka',
    });
    expect(result.deliveryNote).toBeUndefined();
  });

  it.each([
    [dto({ toLocationId: WAREHOUSE.id }), HttpStatus.BAD_REQUEST],
    [dto({ serialNumberIds: [], quantity: 1 }), HttpStatus.BAD_REQUEST],
    [dto({ serialNumberIds: ['s1', 's3'] }), HttpStatus.CONFLICT],
  ])('should reject invalid pieces', async (invalid, status) => {
    await expect(service.create(invalid, 'user')).rejects.toMatchObject({
      status,
    });
    expect(tx.transfer.create).not.toHaveBeenCalled();
  });

  it('should not move tools to a closed site', async () => {
    locations.isClosedWithLock.mockResolvedValue(true);

    await expect(service.create(dto(), 'user')).rejects.toMatchObject({
      status: HttpStatus.CONFLICT,
    });
    expect(locations.isClosedWithLock).toHaveBeenCalledWith(SITE.id, tx);
    expect(articles.changeStock).not.toHaveBeenCalled();
  });

  it('should check the quantity of articles without serial numbers', async () => {
    articles.lock.mockResolvedValue({
      id: 'article',
      serialTracked: false,
      Stock: [{ locationId: WAREHOUSE.id, quantity: 5 }],
      SerialNumbers: [],
    });

    await expect(
      service.create(dto({ quantity: 6 }), 'user')
    ).rejects.toMatchObject({ status: HttpStatus.CONFLICT });

    await service.create(dto({ quantity: 5 }), 'user');

    expect(articles.moveSerialNumbers).not.toHaveBeenCalled();
    expect(articles.changeStock).toHaveBeenCalledWith(
      'article',
      WAREHOUSE.id,
      -5,
      tx
    );
  });

  it('should return 404 for a missing article', async () => {
    articles.lock.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('missing', {
        code: 'P2025',
        clientVersion: 'test',
      })
    );

    await expect(service.create(dto(), 'user')).rejects.toMatchObject({
      status: HttpStatus.NOT_FOUND,
    });
  });

  describe('discard', () => {
    const expectConflict = async () => {
      await expect(service.discard('transfer')).rejects.toMatchObject({
        status: HttpStatus.CONFLICT,
      });
      expect(articles.changeStock).not.toHaveBeenCalled();
    };

    it('should return the pieces to the source', async () => {
      await service.discard('transfer');

      expect(tx.transfer.deleteMany).toHaveBeenCalledWith({
        where: { id: 'transfer', deliveryNoteId: null },
      });
      expect(articles.moveSerialNumbers).toHaveBeenCalledWith(
        ['s3'],
        WAREHOUSE.id,
        tx
      );
      expect(articles.changeStock.mock.calls).toEqual([
        ['article', SITE.id, -1, tx],
        ['article', WAREHOUSE.id, 1, tx],
      ]);
    });

    it('should reject a transfer with a delivery note', async () => {
      tx.transfer.deleteMany.mockResolvedValue({ count: 0 });
      await expectConflict();
    });

    it('should reject a transfer of a closed site', async () => {
      locations.isAnyClosedWithLock.mockResolvedValue(true);
      await expectConflict();
    });

    it('should reject pieces that are elsewhere now', async () => {
      const article = await articles.lock();
      articles.lock.mockResolvedValue({
        ...article,
        SerialNumbers: [{ id: 's3', locationId: WAREHOUSE.id }],
      });
      await expectConflict();
    });

    it('should reject pieces that left and came back', async () => {
      tx.transfer.count.mockResolvedValue(2);
      await expectConflict();
    });

    it('should check the quantity of articles without serial numbers', async () => {
      const transfer = await tx.transfer.findUnique();
      tx.transfer.findUnique.mockResolvedValue({
        ...transfer,
        quantity: 3,
        SerialNumbers: [],
      });
      articles.lock.mockResolvedValue({
        id: 'article',
        Stock: [{ locationId: SITE.id, quantity: 2 }],
        SerialNumbers: [],
      });
      await expectConflict();
    });

    it('should return 404 for a missing transfer', async () => {
      tx.transfer.findUnique.mockResolvedValue(null);

      await expect(service.discard('transfer')).rejects.toMatchObject({
        status: HttpStatus.NOT_FOUND,
      });
    });
  });
});

describe('buildTransferWhere', () => {
  it.each([
    ['false', null],
    ['true', { not: null }],
  ])('should filter by delivery note (%s)', (hasDeliveryNote, expected) => {
    expect(buildTransferWhere({ hasDeliveryNote }).deliveryNoteId).toEqual(
      expected
    );
  });

  it('should return all transfers without the filter', () => {
    expect(buildTransferWhere({})).not.toHaveProperty('deliveryNoteId');
  });
});
