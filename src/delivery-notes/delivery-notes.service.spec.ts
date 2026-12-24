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

  beforeEach(() => {
    tx = {
      $executeRaw: jest.fn(),
      transfer: {
        findMany: jest.fn().mockResolvedValue([transfer('t1'), transfer('t2')]),
      },
      deliveryNote: {
        aggregate: jest.fn().mockResolvedValue({ _max: { sequence: 141 } }),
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
    service = new DeliveryNotesService(
      { $transaction: jest.fn(callback => callback(tx)) } as any,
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

  it('should use the local calendar year', () => {
    expect(getBelgradeYear(new Date('2026-12-31T22:59:00Z'))).toBe(2026);
    expect(getBelgradeYear(new Date('2026-12-31T23:01:00Z'))).toBe(2027);
  });
});
