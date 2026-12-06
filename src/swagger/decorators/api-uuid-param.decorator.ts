import { applyDecorators } from '@nestjs/common';
import { ApiParam } from '@nestjs/swagger';

export function ApiUuidParam(name: string, description: string) {
  return applyDecorators(
    ApiParam({
      name,
      format: 'uuid',
      description,
    })
  );
}
