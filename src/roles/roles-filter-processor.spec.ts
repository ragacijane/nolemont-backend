import { Test, TestingModule } from '@nestjs/testing';
import { FilterOperator } from 'src/enum/FilterOperator';
import { RoleFilterProcessor } from './roles-filter-processor';

describe('RoleFilterProcessor', () => {
  let testProcessor: RoleFilterProcessor;
  let module: TestingModule;

  beforeEach(async () => {
    module = await Test.createTestingModule({
      providers: [RoleFilterProcessor],
    }).compile();

    testProcessor = module.get<RoleFilterProcessor>(RoleFilterProcessor);
  });

  it('should be defined', () => {
    expect(testProcessor).toBeDefined();
  });

  it('should build field-based filters for roles', () => {
    expect(
      testProcessor.processGeneralFilter({
        name: { operator: FilterOperator.LK, value: 'admin' },
      })
    ).toEqual([{ name: { contains: 'admin', mode: 'insensitive' } }]);
  });

  it('should build related filters for permissions relation', () => {
    expect(
      testProcessor.processRelatedFilter({
        Permissions: {
          permission: {
            operator: FilterOperator.EQ,
            value: 'PERM_ROLE_READ',
          },
        },
      })
    ).toEqual([
      {
        Permissions: {
          some: {
            AND: [{ permission: { equals: 'PERM_ROLE_READ' } }],
          },
        },
      },
    ]);
  });
});
