import { Test, TestingModule } from '@nestjs/testing';
import { FilterDto } from 'src/dto/filter.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { CreateUserDto } from './dto/create-user.dto';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

describe('UsersController', () => {
  let testUsersController: UsersController;

  const mockUsersService = {
    create: jest.fn(),
    findAll: jest.fn(),
    filterAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [
        {
          provide: UsersService,
          useValue: mockUsersService,
        },
      ],
    }).compile();

    testUsersController = module.get<UsersController>(UsersController);
  });

  it('should be defined', () => {
    expect(testUsersController).toBeDefined();
  });

  const id = '11111111-1111-1111-1111-111111111111';
  const user = {
    id,
    name: 'Luka Test',
    firstName: 'Luka',
    lastName: 'Test',
    email: 'luka@test.com',
    status: 'ACTIVE',
    roleId: 'role-id',
    Role: { name: 'Magacioner' },
    password: 'hash',
    refreshToken: 'hash',
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  const { Role, password, refreshToken, ...safeUser } = user;
  const response = { ...safeUser, roleName: Role.name };

  beforeEach(() => {
    jest.clearAllMocks();
    mockUsersService.findOne.mockResolvedValue(user);
  });

  it('should return users without the password and refresh token', async () => {
    mockUsersService.findAll.mockResolvedValue([user]);

    const result = await testUsersController.findAll();

    expect(result).toEqual([response]);
    expect(JSON.stringify(result)).not.toContain(password);
    expect(JSON.stringify(result)).not.toContain(refreshToken);
  });

  it('should create a user', async () => {
    const dto = { name: 'Luka' } as CreateUserDto;
    mockUsersService.create.mockResolvedValue({ id });

    await expect(testUsersController.create(dto)).resolves.toEqual(response);
    expect(mockUsersService.create).toHaveBeenCalledWith(dto);
  });

  it('should filter users', async () => {
    const filter: FilterDto = {};
    mockUsersService.filterAll.mockResolvedValue({
      data: [user],
      totalCount: 1,
    });

    await expect(testUsersController.filterAll(filter)).resolves.toEqual({
      data: [response],
      totalCount: 1,
    });
    expect(mockUsersService.filterAll).toHaveBeenCalledWith(filter);
  });

  it('should return one user', async () => {
    await expect(testUsersController.findOne(id)).resolves.toEqual(response);
    expect(mockUsersService.findOne).toHaveBeenCalledWith(id);
  });

  it('should update a user', async () => {
    const dto: UpdateUserDto = { name: 'Luka' } as UpdateUserDto;

    await expect(
      testUsersController.update(id, dto, 'current-user')
    ).resolves.toEqual(response);
    expect(mockUsersService.update).toHaveBeenCalledWith(
      id,
      dto,
      'current-user'
    );
  });

  it('should remove a user', async () => {
    mockUsersService.remove.mockResolvedValue(user);

    await expect(
      testUsersController.remove(id, 'current-user')
    ).resolves.toEqual(response);
    expect(mockUsersService.remove).toHaveBeenCalledWith(id, 'current-user');
  });
});
