import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Inject,
} from '@nestjs/common';
import { LoggerImplementation } from 'src/logger/logger.interface';
import type { Logger } from 'src/logger/logger.interface';
import { LogData } from 'src/logger/log-data.interface';
import { UnexposableException } from 'src/exception/custom-exception';
import {
  extractRequestAndResponse,
  getInternalServerErrorResponse,
  generateStandardLoggingParams,
} from '../exception-helpers';

@Catch()
export class UnexpectedExceptionHandlerFilter implements ExceptionFilter {
  constructor(@Inject(LoggerImplementation) private logger: Logger) {}

  catch(exception: any, host: ArgumentsHost) {
    if (
      exception instanceof HttpException ||
      exception instanceof UnexposableException
    ) {
      throw exception;
    }

    const { req, res } = extractRequestAndResponse(host);

    const logData: LogData = {
      ...generateStandardLoggingParams(req),
      cause: exception,
    };

    this.logger.logUnexposable('UNEXPECTED ERROR', logData);

    res
      .status(HttpStatus.INTERNAL_SERVER_ERROR)
      .json(getInternalServerErrorResponse());
  }
}
