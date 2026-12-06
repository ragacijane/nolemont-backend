import { Test, TestingModule } from '@nestjs/testing';
import { FilterOperator } from 'src/enum/FilterOperator';
import { UserFilterProcessor } from './users-filter-processor';

describe('UserFilterProcessor', () => {
  let testProcessor: UserFilterProcessor;
  let module: TestingModule;

  beforeEach(async () => {
    module = await Test.createTestingModule({
      providers: [UserFilterProcessor],
    }).compile();

    testProcessor = module.get<UserFilterProcessor>(UserFilterProcessor);
  });

  it('should be defined', () => {
    expect(testProcessor).toBeDefined();
  });

  it('should build field-based filters for users', () => {
    expect(
      testProcessor.processGeneralFilter({
        name: { operator: FilterOperator.LK, value: 'luka' },
        email: { operator: FilterOperator.EQ, value: 'luka@test.com' },
      })
    ).toEqual([
      { name: { contains: 'luka', mode: 'insensitive' } },
      { email: { equals: 'luka@test.com' } },
    ]);
  });

  it('should build related filters for role relation', () => {
    expect(
      testProcessor.processRelatedFilter({
        Role: {
          name: { operator: FilterOperator.EQ, value: 'admin' },
        },
      })
    ).toEqual([
      {
        Role: {
          AND: [{ name: { equals: 'admin' } }],
        },
      },
    ]);
  });
});
