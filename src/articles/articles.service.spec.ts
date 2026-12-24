import { HttpStatus } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { I18nService } from 'src/i18n/i18n.service';
import { CENTRAL_WAREHOUSE_ID } from 'src/locations/locations.constants';
import { buildArticleWhere } from './articles.repository';
import { ArticlesService } from './articles.service';
import { ArticleAvailability, CreateArticleDto } from './dto/article.dto';

const ARTICLE_ID = '11111111-1111-1111-1111-111111111111';
const TX = 'tx';

const piece = (id: string, serialNumber: string) => ({
  id,
  serialNumber,
  note: '',
  status: 'AVAILABLE',
  locationId: CENTRAL_WAREHOUSE_ID,
});

const buildArticle = (overrides: Record<string, unknown> = {}) => ({
  id: ARTICLE_ID,
  code: 'AL-1',
  name: 'Bušilica',
  serialTracked: true,
  brandId: 'makita',
  Brand: { name: 'Makita' },
  modelNumber: 'DDF482',
  purchaseDate: new Date('2026-12-01'),
  imageFileId: null,
  Stock: [{ locationId: CENTRAL_WAREHOUSE_ID, quantity: 1 }],
  SerialNumbers: [piece('s1', 'SN-1')],
  ...overrides,
});

const createDto = (overrides: Partial<CreateArticleDto> = {}) =>
  ({
    code: 'AL-1',
    name: 'Bušilica',
    serialTracked: true,
    serialNumbers: ['SN-1', ' SN-2 '],
    brandId: 'makita',
    modelNumber: 'DDF482',
    categoryId: 'power',
    ...overrides,
  }) as CreateArticleDto;

describe('ArticlesService', () => {
  let service: ArticlesService;
  let repository: Record<string, jest.Mock>;
  let files: Record<string, jest.Mock>;

  beforeEach(() => {
    repository = {
      executeTransaction: jest.fn(callback => callback(TX)),
      getById: jest.fn().mockResolvedValue(buildArticle()),
      getModelsOfBrand: jest.fn().mockResolvedValue([]),
      create: jest.fn().mockResolvedValue({ id: ARTICLE_ID }),
      update: jest.fn().mockResolvedValue(buildArticle()),
      delete: jest.fn().mockResolvedValue(buildArticle()),
      countTransfers: jest.fn().mockResolvedValue(0),
      lock: jest.fn().mockResolvedValue(buildArticle()),
      addSerialNumbers: jest.fn(),
      getSerialNumber: jest.fn(),
      updateSerialNumber: jest.fn(),
      deleteSerialNumber: jest.fn(),
      changeStock: jest.fn(),
    };
    files = {
      saveFile: jest.fn().mockResolvedValue({ id: 'new-file' }),
      deleteFile: jest.fn().mockResolvedValue(undefined),
    };
    service = new ArticlesService(
      repository as any,
      { assertTypeInGroup: jest.fn() } as any,
      files as any,
      new I18nService()
    );
  });

  describe('create', () => {
    it('should put every new piece in the central warehouse', async () => {
      await service.create(createDto());

      expect(repository.addSerialNumbers).toHaveBeenCalledWith(
        ARTICLE_ID,
        ['SN-1', 'SN-2'],
        TX
      );
      expect(repository.changeStock).toHaveBeenCalledWith(
        ARTICLE_ID,
        CENTRAL_WAREHOUSE_ID,
        2,
        TX
      );
    });

    it('should use the quantity for articles without serial numbers', async () => {
      await service.create(
        createDto({
          serialTracked: false,
          serialNumbers: undefined,
          quantity: 20,
        })
      );

      expect(repository.addSerialNumbers).not.toHaveBeenCalled();
      expect(repository.changeStock).toHaveBeenCalledWith(
        ARTICLE_ID,
        CENTRAL_WAREHOUSE_ID,
        20,
        TX
      );
    });

    it.each([
      [createDto({ serialNumbers: [' '] }), HttpStatus.BAD_REQUEST],
      [createDto({ serialNumbers: ['SN-1', 'sn-1'] }), HttpStatus.CONFLICT],
      [createDto({ serialTracked: false }), HttpStatus.BAD_REQUEST],
    ])('should reject invalid pieces', async (dto, status) => {
      await expect(service.create(dto)).rejects.toMatchObject({ status });
      expect(repository.create).not.toHaveBeenCalled();
    });

    it('should not create a second article for the same model', async () => {
      repository.getModelsOfBrand.mockResolvedValue([
        { id: 'other', code: 'AL-9', modelNumber: 'ddf482' },
      ]);

      await expect(service.create(createDto())).rejects.toMatchObject({
        status: HttpStatus.CONFLICT,
        message: expect.stringContaining('AL-9'),
      });
    });
  });

  describe('addStock', () => {
    it('should reject a serial number the article already has', async () => {
      await expect(
        service.addStock(ARTICLE_ID, { serialNumbers: ['sn-1'] })
      ).rejects.toMatchObject({ status: HttpStatus.CONFLICT });
    });

    it('should return 404 for a missing article', async () => {
      repository.lock.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError('missing', {
          code: 'P2025',
          clientVersion: 'test',
        })
      );

      await expect(
        service.addStock(ARTICLE_ID, { serialNumbers: ['SN-2'] })
      ).rejects.toMatchObject({ status: HttpStatus.NOT_FOUND });
    });
  });

  describe('serial numbers', () => {
    it('should lower the stock when a piece is deleted', async () => {
      repository.getSerialNumber.mockResolvedValue({
        ...piece('s1', 'SN-1'),
        locationId: 'site',
        _count: { Transfers: 0 },
      });

      await service.removeSerialNumber(ARTICLE_ID, 's1');

      expect(repository.changeStock).toHaveBeenCalledWith(
        ARTICLE_ID,
        'site',
        -1,
        TX
      );
    });

    it('should keep a piece that was transferred', async () => {
      repository.getSerialNumber.mockResolvedValue({
        ...piece('s1', 'SN-1'),
        _count: { Transfers: 1 },
      });

      await expect(
        service.removeSerialNumber(ARTICLE_ID, 's1')
      ).rejects.toMatchObject({ status: HttpStatus.CONFLICT });
      expect(repository.deleteSerialNumber).not.toHaveBeenCalled();
    });

    it('should not update a piece of another article', async () => {
      await expect(
        service.updateSerialNumber(ARTICLE_ID, 'other', { note: 'x' })
      ).rejects.toMatchObject({ status: HttpStatus.NOT_FOUND });
    });
  });

  it('should clear optional fields and leave missing fields unchanged', async () => {
    await service.update(ARTICLE_ID, { brandId: '', purchaseDate: null });

    expect(repository.update).toHaveBeenCalledWith(ARTICLE_ID, {
      brandId: null,
      purchaseDate: null,
    });
  });

  it('should not delete an article with transfers', async () => {
    repository.countTransfers.mockResolvedValue(1);

    await expect(service.remove(ARTICLE_ID)).rejects.toMatchObject({
      status: HttpStatus.CONFLICT,
    });
    expect(repository.delete).not.toHaveBeenCalled();
  });

  it('should replace the uploaded image and accept only images', async () => {
    const image = { mimetype: 'image/png' } as any;
    repository.getById.mockResolvedValue(
      buildArticle({ imageFileId: 'old-file' })
    );

    await service.updateImage(ARTICLE_ID, image);

    expect(repository.update).toHaveBeenCalledWith(ARTICLE_ID, {
      imageFileId: 'new-file',
    });
    expect(files.deleteFile).toHaveBeenCalledWith('old-file');
    await expect(
      service.updateImage(ARTICLE_ID, { mimetype: 'text/html' } as any)
    ).rejects.toMatchObject({ status: HttpStatus.BAD_REQUEST });
  });
});

describe('buildArticleWhere', () => {
  it('should match every search word and ignore empty filters', () => {
    const where = buildArticleWhere({ search: 'makita  sn-1', brandId: '' });

    expect(where.AND).toHaveLength(2);
    expect(where.brandId).toBeUndefined();
  });

  it('should treat pieces outside the central warehouse as in use', () => {
    const where = JSON.stringify(
      buildArticleWhere({ status: ArticleAvailability.IN_USE })
    );

    expect(where).toContain(
      `"status":"AVAILABLE","locationId":{"not":"${CENTRAL_WAREHOUSE_ID}"}`
    );
    expect(where).toContain('"serialTracked":false');
  });
});
