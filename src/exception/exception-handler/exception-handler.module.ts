import { Global, Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { UnexposableExceptionHandlerFilter } from './unexposable-exception-handler/unexposable-exception-handler.filter';
import { ExposableExceptionHandlerFilter } from './exposable-exception-handler/exposable-exception-handler.filter';
import { UnexpectedExceptionHandlerFilter } from './unexpected-exception-handler/unexpected-exception-handler.filter';

@Global()
@Module({
  providers: [
    // Nest runs global filters from last to first, so the catch-all goes first.
    { provide: APP_FILTER, useClass: UnexpectedExceptionHandlerFilter },
    { provide: APP_FILTER, useClass: UnexposableExceptionHandlerFilter },
    { provide: APP_FILTER, useClass: ExposableExceptionHandlerFilter },
  ],
})
export class ExceptionHandler {}
