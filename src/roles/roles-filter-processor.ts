import { Injectable } from '@nestjs/common';
import { BaseFilterProcessor } from 'src/base-classes/base-filter-processor/base-filter-processor';

@Injectable()
export class RoleFilterProcessor extends BaseFilterProcessor {
  protected readonly generalFilterFields = ['name', 'createdAt'] as const;
  protected readonly relatedFilterConfig = {
    Permissions: {
      fields: ['permission'] as const,
      kind: 'many' as const,
    },
  };
}
