import { Injectable } from '@nestjs/common';
import { BaseFilterProcessor } from 'src/base-classes/base-filter-processor/base-filter-processor';

@Injectable()
export class UserFilterProcessor extends BaseFilterProcessor {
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
}
