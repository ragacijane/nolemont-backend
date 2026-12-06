import { FilterDto } from 'src/dto/filter.dto';
import { GeneralFilterValueDto } from 'src/dto/general-filter.dto';
import { FilterOperator } from 'src/enum/FilterOperator';

type RelationFilterConfig = {
  fields: readonly string[];
  kind: 'one' | 'many';
};

export abstract class BaseFilterProcessor {
  protected abstract readonly generalFilterFields: readonly string[];
  protected readonly relatedFilterConfig: Record<string, RelationFilterConfig> =
    {};

  protected buildFieldCondition(
    field: string,
    filterValue?: GeneralFilterValueDto
  ) {
    if (!filterValue || !filterValue.operator) {
      return undefined;
    }

    const { operator, value } = filterValue;

    switch (operator) {
      case FilterOperator.EQ:
        return { [field]: { equals: value } };
      case FilterOperator.LK:
        return { [field]: { contains: value, mode: 'insensitive' } };
      case FilterOperator.LT:
        return { [field]: { lt: value } };
      case FilterOperator.GT:
        return { [field]: { gt: value } };
      case FilterOperator.LTE:
        return { [field]: { lte: value } };
      case FilterOperator.GTE:
        return { [field]: { gte: value } };
      case FilterOperator.BTIN:
      case FilterOperator.BTEX: {
        if (!Array.isArray(value) || value.length !== 2) {
          return undefined;
        }

        const [from, to] = value;

        return operator === FilterOperator.BTIN
          ? { [field]: { gte: from, lte: to } }
          : { [field]: { gt: from, lt: to } };
      }
      default:
        return undefined;
    }
  }

  protected processFieldFilters(
    filters: Record<string, GeneralFilterValueDto> | undefined,
    allowedFields: readonly string[]
  ): any[] {
    if (!filters || allowedFields.length === 0) {
      return [];
    }

    return Object.entries(filters)
      .filter(([field]) => allowedFields.includes(field))
      .map(([field, filterValue]) =>
        this.buildFieldCondition(field, filterValue)
      )
      .filter(Boolean);
  }

  public processGeneralFilter(
    generalFilter?: Record<string, GeneralFilterValueDto>
  ): any[] {
    return this.processFieldFilters(generalFilter, this.generalFilterFields);
  }

  public processRelatedFilter(
    relatedFilter?: Record<string, Record<string, GeneralFilterValueDto>>
  ): any[] {
    if (!relatedFilter) {
      return [];
    }

    return Object.entries(relatedFilter)
      .map(([relationName, relationFilters]) => {
        const relationConfig = this.relatedFilterConfig[relationName];

        if (!relationConfig) {
          return undefined;
        }

        const relationConditions = this.processFieldFilters(
          relationFilters,
          relationConfig.fields
        );

        if (relationConditions.length === 0) {
          return undefined;
        }

        const nestedWhere = { AND: relationConditions };

        return relationConfig.kind === 'many'
          ? { [relationName]: { some: nestedWhere } }
          : { [relationName]: nestedWhere };
      })
      .filter(Boolean);
  }

  protected processSpecificFilter(
    _specific?: Record<string, unknown>
  ): Record<string, unknown> | undefined {
    return undefined;
  }

  public generateQuery(filter: FilterDto): any {
    const query: any = {};
    const whereClauses: any[] = [
      ...this.processGeneralFilter(filter.general),
      ...this.processRelatedFilter(filter.related),
    ];
    const specificWhere = this.processSpecificFilter(filter.specific);

    if (specificWhere) {
      whereClauses.push(specificWhere);
    }

    if (whereClauses.length > 0) {
      query.where = {
        AND: whereClauses,
      };
    }

    if (filter.skip !== undefined) {
      query.skip = filter.skip;
    }

    if (filter.take !== undefined) {
      query.take = filter.take;
    }

    if (filter.orderBy) {
      query.orderBy = filter.orderBy;
    }

    if (filter.include) {
      query.include = filter.include;
    }

    return query;
  }
}
