import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AppService } from './app.service';
import {
  ApiAutoResponse,
  ApiOperationSummary,
} from './swagger/decorators/response.decorators';

@ApiTags('App')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @ApiOperationSummary('Health check')
  @ApiAutoResponse({
    type: Object,
    errorStatuses: [500],
  })
  @Get('health')
  getHealth() {
    return this.appService.getHealth();
  }

  @ApiOperationSummary('Health check alias')
  @ApiAutoResponse({
    type: Object,
    errorStatuses: [500],
  })
  @Get('gethealth')
  getHealthAlias() {
    return this.appService.getHealth();
  }
}
