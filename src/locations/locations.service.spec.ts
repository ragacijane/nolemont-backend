import { HttpException, HttpStatus } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Prisma } from '@prisma/client';
import { I18nService } from 'src/i18n/i18n.service';
import { CreateLocationDto } from './dto/create-location.dto';
import { LocationsRepository } from './locations.repository';
import { LocationsService } from './locations.service';

const LOCATION_ID = '11111111-1111-1111-1111-111111111111';
const CREATED_AT = new Date('2026-12-01T10:00:00.000Z');

function buildLocation(overrides: Record<string, unknown> = {}) {
  return {
    id: LOCATION_ID,
    code: 'CM',
    name: 'Centralni magacin',
    primaryContact: '',
    address: '',
    openedAt: null,
    createdAt: CREATED_AT,
    updatedAt: CREATED_AT,
    ...overrides,
  };
}

function prismaError(code: string) {
  return new Prisma.PrismaClientKnownRequestError('Prisma error', {
    code,
    clientVersion: 'test',
  });
}

describe('LocationsService', () => {
  let testLocationsService: LocationsService;
  let mockRepository: any;

  beforeEach(async () => {
    mockRepository = {
      createLocation: jest.fn(),
      getLocations: jest.fn(),
      getLocationById: jest.fn(),
      updateLocationById: jest.fn(),
      deleteLocationById: jest.fn(),
      countLocationReferences: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LocationsService,
        {
          provide: LocationsRepository,
          useValue: mockRepository,
        },
        I18nService,
      ],
    }).compile();

    testLocationsService = module.get<LocationsService>(LocationsService);
  });

  describe('create', () => {
    it('should create a location with defaults for optional fields', async () => {
      const dto: CreateLocationDto = { code: 'CM', name: 'Centralni magacin' };
      mockRepository.createLocation.mockResolvedValueOnce(buildLocation());

      const result = await testLocationsService.create(dto);

      expect(mockRepository.createLocation).toHaveBeenCalledWith({
        code: 'CM',
        name: 'Centralni magacin',
        primaryContact: '',
        address: '',
        openedAt: null,
      });
      expect(result).toEqual({
        id: LOCATION_ID,
        code: 'CM',
        name: 'Centralni magacin',
        primaryContact: '',
        address: '',
        openedAt: null,
        createdAt: CREATED_AT,
        updatedAt: CREATED_AT,
      });
    });

    it('should map openedAt to a YYYY-MM-DD string', async () => {
      const dto: CreateLocationDto = {
        code: 'CM',
        name: 'Centralni magacin',
        openedAt: '2026-01-15',
      };
      mockRepository.createLocation.mockResolvedValueOnce(
        buildLocation({ openedAt: new Date('2026-01-15T00:00:00.000Z') })
      );

      const result = await testLocationsService.create(dto);

      expect(mockRepository.createLocation).toHaveBeenCalledWith(
        expect.objectContaining({
          openedAt: new Date('2026-01-15'),
        })
      );
      expect(result.openedAt).toBe('2026-01-15');
    });

    it('should throw 409 when the code already exists', async () => {
      mockRepository.createLocation.mockRejectedValueOnce(prismaError('P2002'));

      await expect(
        testLocationsService.create({ code: 'CM', name: 'Duplicate' })
      ).rejects.toThrow(
        new HttpException(
          'Location with code: CM already exists.',
          HttpStatus.CONFLICT
        )
      );
    });

    it('should rethrow unknown errors', async () => {
      const error = new Error('boom');
      mockRepository.createLocation.mockRejectedValueOnce(error);

      await expect(
        testLocationsService.create({ code: 'CM', name: 'X' })
      ).rejects.toBe(error);
    });
  });

  describe('findAll', () => {
    it('should return all locations', async () => {
      mockRepository.getLocations.mockResolvedValueOnce([
        buildLocation(),
        buildLocation({ id: '22222222-2222-2222-2222-222222222222' }),
      ]);

      const result = await testLocationsService.findAll();

      expect(result).toHaveLength(2);
      expect(mockRepository.getLocations).toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('should throw 404 when the location does not exist', async () => {
      mockRepository.getLocationById.mockResolvedValueOnce(null);

      await expect(testLocationsService.findOne(LOCATION_ID)).rejects.toThrow(
        new HttpException(
          `Location with id: ${LOCATION_ID} doesn't exist.`,
          HttpStatus.NOT_FOUND
        )
      );
    });

    it('should return the location', async () => {
      mockRepository.getLocationById.mockResolvedValueOnce(buildLocation());

      const result = await testLocationsService.findOne(LOCATION_ID);

      expect(result.id).toBe(LOCATION_ID);
      expect(mockRepository.getLocationById).toHaveBeenCalledWith(LOCATION_ID);
    });
  });

  describe('update', () => {
    it('should throw 404 when the location does not exist', async () => {
      mockRepository.getLocationById.mockResolvedValueOnce(null);

      await expect(
        testLocationsService.update(LOCATION_ID, { name: 'New' })
      ).rejects.toThrow(
        new HttpException(
          `Location with id: ${LOCATION_ID} doesn't exist.`,
          HttpStatus.NOT_FOUND
        )
      );
      expect(mockRepository.updateLocationById).not.toHaveBeenCalled();
    });

    it('should only send provided fields and clear openedAt with null', async () => {
      mockRepository.getLocationById.mockResolvedValueOnce(buildLocation());
      mockRepository.updateLocationById.mockResolvedValueOnce(
        buildLocation({ name: 'New' })
      );

      const result = await testLocationsService.update(LOCATION_ID, {
        name: 'New',
        openedAt: null,
      });

      expect(mockRepository.updateLocationById).toHaveBeenCalledWith(
        LOCATION_ID,
        { name: 'New', openedAt: null }
      );
      expect(result.name).toBe('New');
    });

    it('should throw 409 when the new code already exists', async () => {
      mockRepository.getLocationById.mockResolvedValueOnce(buildLocation());
      mockRepository.updateLocationById.mockRejectedValueOnce(
        prismaError('P2002')
      );

      await expect(
        testLocationsService.update(LOCATION_ID, { code: 'TAKEN' })
      ).rejects.toThrow(
        new HttpException(
          'Location with code: TAKEN already exists.',
          HttpStatus.CONFLICT
        )
      );
    });
  });

  describe('remove', () => {
    it('should throw 404 when the location does not exist', async () => {
      mockRepository.getLocationById.mockResolvedValueOnce(null);

      await expect(testLocationsService.remove(LOCATION_ID)).rejects.toThrow(
        new HttpException(
          `Location with id: ${LOCATION_ID} doesn't exist.`,
          HttpStatus.NOT_FOUND
        )
      );
    });

    it('should throw 409 when the location is still referenced', async () => {
      mockRepository.getLocationById.mockResolvedValueOnce(buildLocation());
      mockRepository.countLocationReferences.mockResolvedValueOnce(3);

      await expect(testLocationsService.remove(LOCATION_ID)).rejects.toThrow(
        expect.objectContaining({ status: HttpStatus.CONFLICT })
      );
      expect(mockRepository.deleteLocationById).not.toHaveBeenCalled();
    });

    it('should throw 409 when the delete hits a foreign key error', async () => {
      mockRepository.getLocationById.mockResolvedValueOnce(buildLocation());
      mockRepository.countLocationReferences.mockResolvedValueOnce(0);
      mockRepository.deleteLocationById.mockRejectedValueOnce(
        prismaError('P2003')
      );

      await expect(testLocationsService.remove(LOCATION_ID)).rejects.toThrow(
        expect.objectContaining({ status: HttpStatus.CONFLICT })
      );
    });

    it('should delete an unreferenced location', async () => {
      mockRepository.getLocationById.mockResolvedValueOnce(buildLocation());
      mockRepository.countLocationReferences.mockResolvedValueOnce(0);
      mockRepository.deleteLocationById.mockResolvedValueOnce(buildLocation());

      const result = await testLocationsService.remove(LOCATION_ID);

      expect(result.id).toBe(LOCATION_ID);
      expect(mockRepository.deleteLocationById).toHaveBeenCalledWith(
        LOCATION_ID
      );
    });
  });
});
