import { Test, TestingModule } from '@nestjs/testing';
import { CreateLocationDto } from './dto/create-location.dto';
import { LocationsController } from './locations.controller';
import { LocationsService } from './locations.service';

describe('LocationsController', () => {
  let testLocationsController: LocationsController;
  let mockService: any;

  beforeEach(async () => {
    mockService = {
      create: jest.fn(),
      findAll: jest.fn(),
      findOne: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [LocationsController],
      providers: [
        {
          provide: LocationsService,
          useValue: mockService,
        },
      ],
    }).compile();

    testLocationsController =
      module.get<LocationsController>(LocationsController);
  });

  it('should be defined', () => {
    expect(testLocationsController).toBeDefined();
  });

  describe('create', () => {
    it('should create and return a location', async () => {
      const dto: CreateLocationDto = { code: 'CM', name: 'Centralni magacin' };
      const created = { id: '11111111-1111-1111-1111-111111111111', ...dto };
      mockService.create.mockResolvedValue(created);

      expect(await testLocationsController.create(dto)).toEqual(created);
      expect(mockService.create).toHaveBeenCalledWith(dto);
    });
  });

  describe('findAll', () => {
    it('should return all locations', async () => {
      const locations = [{ code: 'CM' }, { code: 'TI-BOYSEN' }];
      mockService.findAll.mockResolvedValue(locations);

      expect(await testLocationsController.findAll()).toEqual(locations);
      expect(mockService.findAll).toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('should return a location by id', async () => {
      const id = '11111111-1111-1111-1111-111111111111';
      const location = { id, code: 'CM' };
      mockService.findOne.mockResolvedValue(location);

      expect(await testLocationsController.findOne(id)).toEqual(location);
      expect(mockService.findOne).toHaveBeenCalledWith(id);
    });
  });

  describe('update', () => {
    it('should update and return the location', async () => {
      const id = '11111111-1111-1111-1111-111111111111';
      const dto = { name: 'Renamed' };
      const updated = { id, code: 'CM', name: 'Renamed' };
      mockService.update.mockResolvedValue(updated);

      expect(await testLocationsController.update(id, dto)).toEqual(updated);
      expect(mockService.update).toHaveBeenCalledWith(id, dto);
    });
  });

  describe('remove', () => {
    it('should remove a location by id', async () => {
      const id = '11111111-1111-1111-1111-111111111111';
      const location = { id, code: 'CM' };
      mockService.remove.mockResolvedValue(location);

      expect(await testLocationsController.remove(id)).toEqual(location);
      expect(mockService.remove).toHaveBeenCalledWith(id);
    });
  });
});
