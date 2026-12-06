import { Test, TestingModule } from '@nestjs/testing';
import { FilterDto } from 'src/dto/filter.dto';
import { FilterOperator } from 'src/enum/FilterOperator';
import { BaseFilterProcessor } from './base-filter-processor';

class FilterProcessorImplementation extends BaseFilterProcessor {
  protected readonly generalFilterFields = [
    'name',
    'email',
    'createdAt',
  ] as const;
  protected readonly relatedFilterConfig = {
    Role: {
      fields: ['name'] as const,
      kind: 'one' as const,
    },
  };

  protected override processSpecificFilter(
    specific?: Record<string, unknown>
  ): Record<string, unknown> | undefined {
    if (!specific?.excludeEmail) {
      return undefined;
    }

    return {
      email: {
        not: specific.excludeEmail,
      },
    };
  }
}

describe('BaseFilterProcessor', () => {
  let processor: FilterProcessorImplementation;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [FilterProcessorImplementation],
    }).compile();

    processor = module.get(FilterProcessorImplementation);
  });

  it('should be defined', () => {
    expect(processor).toBeDefined();
  });

  describe('processGeneralFilter', () => {
    it('should create field-level filter conditions', () => {
      expect(
        processor.processGeneralFilter({
          name: { operator: FilterOperator.LK, value: 'luka' },
          email: { operator: FilterOperator.EQ, value: 'luka@test.com' },
        })
      ).toEqual([
        { name: { contains: 'luka', mode: 'insensitive' } },
        { email: { equals: 'luka@test.com' } },
      ]);
    });

    it('should ignore fields outside the allowed general filter list', () => {
      expect(
        processor.processGeneralFilter({
          invalid: { operator: FilterOperator.EQ, value: 'x' },
        } as any)
      ).toEqual([]);
    });

    it('should return an empty list when general filter is missing', () => {
      expect(processor.processGeneralFilter(undefined)).toEqual([]);
    });
  });

  describe('generateQuery', () => {
    it('should generate query with field filters, related filters, include, pagination and sorting', () => {
      const filter: FilterDto = {
        general: {
          name: { operator: FilterOperator.LK, value: 'john' },
          createdAt: {
            operator: FilterOperator.BTIN,
            value: ['2026-01-01', '2026-12-31'],
          },
        },
        related: {
          Role: {
            name: { operator: FilterOperator.EQ, value: 'admin' },
          },
        },
        specific: {
          excludeEmail: 'blocked@test.com',
        },
        include: {
          Role: true,
        },
        skip: 5,
        take: 10,
        orderBy: { createdAt: 'desc' },
      };

      expect(processor.generateQuery(filter)).toEqual({
        where: {
          AND: [
            { name: { contains: 'john', mode: 'insensitive' } },
            { createdAt: { gte: '2026-01-01', lte: '2026-12-31' } },
            {
              Role: {
                AND: [{ name: { equals: 'admin' } }],
              },
            },
            {
              email: {
                not: 'blocked@test.com',
              },
            },
          ],
        },
        include: {
          Role: true,
        },
        skip: 5,
        take: 10,
        orderBy: { createdAt: 'desc' },
      });
    });

    it('should not create where clause when no filters are present', () => {
      expect(processor.generateQuery({ skip: 0, take: 20 })).toEqual({
        skip: 0,
        take: 20,
      });
    });
  });
});
