import { applyDecorators, HttpStatus } from '@nestjs/common';
import {
  ApiResponseOptions,
  ApiBadRequestResponse,
  ApiForbiddenResponse,
  ApiInternalServerErrorResponse,
  ApiNotFoundResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ErrorResponseDto } from 'src/dto/error-response.dto';
import {
  ERROR_RESPONSE_EXAMPLES,
  RESPONSE_DESCRIPTIONS,
} from '../constants/response.constants';

type SwaggerErrorResponseDecorator = (
  options?: ApiResponseOptions
) => MethodDecorator & ClassDecorator;

const ERROR_RESPONSE_DECORATORS: Record<number, SwaggerErrorResponseDecorator> =
  {
    [HttpStatus.BAD_REQUEST]: ApiBadRequestResponse,
    [HttpStatus.UNAUTHORIZED]: ApiUnauthorizedResponse,
    [HttpStatus.FORBIDDEN]: ApiForbiddenResponse,
    [HttpStatus.NOT_FOUND]: ApiNotFoundResponse,
    [HttpStatus.INTERNAL_SERVER_ERROR]: ApiInternalServerErrorResponse,
  };

export function ApiErrorResponses(
  statuses: number[] = [
    HttpStatus.BAD_REQUEST,
    HttpStatus.UNAUTHORIZED,
    HttpStatus.FORBIDDEN,
    HttpStatus.NOT_FOUND,
    HttpStatus.INTERNAL_SERVER_ERROR,
  ]
): MethodDecorator {
  const decorators = statuses
    .map(status => {
      const responseDecorator = ERROR_RESPONSE_DECORATORS[status];
      const example = ERROR_RESPONSE_EXAMPLES[status];

      if (!responseDecorator || !example) {
        return null;
      }

      return responseDecorator({
        description:
          example.description ?? RESPONSE_DESCRIPTIONS.internalServerError,
        type: ErrorResponseDto,
        schema: {
          example: example.value,
        },
      });
    })
    .filter(
      (
        decorator
      ): decorator is MethodDecorator & ClassDecorator & PropertyDecorator =>
        decorator !== null
    );

  return applyDecorators(...decorators);
}
