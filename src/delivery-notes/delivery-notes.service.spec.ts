import { HttpStatus } from '@nestjs/common';
import { I18nService } from 'src/i18n/i18n.service';
import {
  DeliveryNotesService,
  getBelgradeYear,
} from './delivery-notes.service';

const transfer = (id: string, overrides: Record<string, unknown> = {}) => ({
  id,
  fromLocationId: 'warehouse',
  toLocationId: 'site',
  deliveryNoteId: null,
  ...overrides,
});

describe('DeliveryNotesService', () => {
  let service: DeliveryNotesService;
  let tx: any;
  let locations: { isAnyClosedWithLock: jest.Mock };

  beforeEach(() => {
    tx = {
      $executeRaw: jest.fn(),
      $queryRaw: jest.fn(),
      transfer: {
        updateMany: jest.fn(),
        count: jest.fn().mockResolvedValue(1),
        findMany: jest.fn().mockResolvedValue([transfer('t1'), transfer('t2')]),
      },
      deliveryNote: {
        aggregate: jest.fn().mockResolvedValue({ _max: { sequence: 141 } }),
        findUnique: jest.fn().mockResolvedValue({
          id: 'note',
          year: 2026,
          fromLocationId: 'warehouse',
          toLocationId: 'site',
        }),
        update: jest.fn().mockResolvedValue({
          id: 'note',
          sequence: 142,
          year: 2026,
          FromLocation: { id: 'warehouse' },
          ToLocation: { id: 'site' },
          CreatedBy: { name: 'Luka' },
          Transfers: [],
        }),
        create: jest.fn(({ data }) =>
          Promise.resolve({
            ...data,
            id: 'note',
            FromLocation: { id: 'warehouse' },
            ToLocation: { id: 'site' },
            CreatedBy: { name: 'Luka' },
            Transfers: [],
          })
        ),
      },
    };
    locations = { isAnyClosedWithLock: jest.fn().mockResolvedValue(false) };
    service = new DeliveryNotesService(
      { $transaction: jest.fn(callback => callback(tx)) } as any,
      locations as any,
      new I18nService()
    );
  });

  const create = (transferIds = ['t1', 't2']) =>
    service.create(
      { transferIds, issuedAt: '2026-12-15T09:30:00.000Z' },
      'user'
    );

  it('should group the transfers under the next number of the year', async () => {
    await expect(create()).resolves.toMatchObject({ number: '142/2026' });
    expect(tx.deliveryNote.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          fromLocationId: 'warehouse',
          toLocationId: 'site',
          Transfers: { connect: [{ id: 't1' }, { id: 't2' }] },
        }),
      })
    );
  });

  it('should start with 1 in a new year', async () => {
    tx.deliveryNote.aggregate.mockResolvedValue({ _max: { sequence: null } });

    await expect(create()).resolves.toMatchObject({ number: '1/2026' });
  });

  it.each([
    ['missing', [transfer('t1')], HttpStatus.NOT_FOUND],
    [
      'already on a note',
      [transfer('t1'), transfer('t2', { deliveryNoteId: 'other' })],
      HttpStatus.CONFLICT,
    ],
    [
      'with different routes',
      [transfer('t1'), transfer('t2', { toLocationId: 'site-2' })],
      HttpStatus.BAD_REQUEST,
    ],
  ])('should reject transfers %s', async (_name, transfers, status) => {
    tx.transfer.findMany.mockResolvedValue(transfers);

    await expect(create()).rejects.toMatchObject({ status });
    expect(tx.deliveryNote.create).not.toHaveBeenCalled();
  });

  describe('update', () => {
    it('should release removed transfers and take the added ones', async () => {
      tx.transfer.findMany.mockResolvedValue([transfer('t3')]);

      await expect(
        service.update('note', {
          removeTransferIds: ['t1'],
          addTransferIds: ['t3'],
          receivedBy: 'Jovan',
        })
      ).resolves.toMatchObject({ number: '142/2026' });

      expect(tx.transfer.updateMany.mock.calls).toEqual([
        [
          {
            where: { id: { in: ['t1'] }, deliveryNoteId: 'note' },
            data: { deliveryNoteId: null },
          },
        ],
        [{ where: { id: { in: ['t3'] } }, data: { deliveryNoteId: 'note' } }],
      ]);
      expect(tx.deliveryNote.update.mock.calls[0][0].data).toEqual({
        receivedBy: 'Jovan',
      });
    });

    it('should keep at least one item', async () => {
      tx.transfer.count.mockResolvedValue(0);

      await expect(
        service.update('note', { removeTransferIds: ['t1'] })
      ).rejects.toMatchObject({ status: HttpStatus.BAD_REQUEST });
      expect(tx.deliveryNote.update).not.toHaveBeenCalled();
    });

    it('should not remove items when a location is closed', async () => {
      locations.isAnyClosedWithLock.mockResolvedValue(true);

      await expect(
        service.update('note', { removeTransferIds: ['t1'] })
      ).rejects.toMatchObject({ status: HttpStatus.CONFLICT });
      expect(tx.transfer.updateMany).not.toHaveBeenCalled();
    });

    it.each([
      [transfer('t3', { deliveryNoteId: 'other' }), HttpStatus.CONFLICT],
      [transfer('t3', { toLocationId: 'site-2' }), HttpStatus.BAD_REQUEST],
    ])('should reject unsuitable added transfers', async (added, status) => {
      tx.transfer.findMany.mockResolvedValue([added]);

      await expect(
        service.update('note', { addTransferIds: ['t3'] })
      ).rejects.toMatchObject({ status });
    });

    it('should keep the year of the number', async () => {
      await expect(
        service.update('note', { issuedAt: '2027-01-02T10:00:00.000Z' })
      ).rejects.toMatchObject({
        status: HttpStatus.BAD_REQUEST,
        message: expect.stringContaining('2026'),
      });
    });
  });

  it('should use the local calendar year', () => {
    expect(getBelgradeYear(new Date('2026-12-31T22:59:00Z'))).toBe(2026);
    expect(getBelgradeYear(new Date('2026-12-31T23:01:00Z'))).toBe(2027);
  });
});
