import { applyDecorators, RequestMethod, Type } from '@nestjs/common';
import { METHOD_METADATA } from '@nestjs/common/constants';
import {
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
} from '@nestjs/swagger';
import { RESPONSE_DESCRIPTIONS } from '../constants/response.constants';
import { ApiErrorResponses } from './api-error-responses.decorator';

type SwaggerResponseType = Type<unknown> | [Type<unknown>] | string;

export interface StandardResponseOptions {
  type?: SwaggerResponseType;
  isArray?: boolean;
  description?: string;
  createdDescription?: string;
  okDescription?: string;
  errorStatuses?: number[];
}

export function ApiOk(options: StandardResponseOptions = {}) {
  return ApiOkResponse({
    description:
      options.okDescription ?? options.description ?? RESPONSE_DESCRIPTIONS.ok,
    type: options.type,
    isArray: options.isArray,
  });
}

export function ApiCreated(options: StandardResponseOptions = {}) {
  return ApiCreatedResponse({
    description:
      options.createdDescription ??
      options.description ??
      RESPONSE_DESCRIPTIONS.created,
    type: options.type,
    isArray: options.isArray,
  });
}

export function ApiOperationSummary(
  summary: string,
  description?: string
): MethodDecorator {
  return ApiOperation({ summary, description });
}

export function ApiAutoResponse(
  options: StandardResponseOptions = {}
): MethodDecorator {
  return (target, propertyKey, descriptor) => {
    if (!descriptor?.value) {
      return descriptor as PropertyDescriptor;
    }

    const requestMethod = Reflect.getMetadata(
      METHOD_METADATA,
      descriptor.value
    ) as RequestMethod | undefined;

    const successDecorator =
      requestMethod === RequestMethod.POST
        ? ApiCreated(options)
        : ApiOk(options);

    applyDecorators(successDecorator, ApiErrorResponses(options.errorStatuses))(
      target,
      propertyKey,
      descriptor
    );

    return descriptor;
  };
}
