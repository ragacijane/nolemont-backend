import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

type HealthResponse = {
  status: 'ok';
  service: string;
  version: string;
  timestamp: string;
};

@Injectable()
export class AppService {
  constructor(private readonly configService: ConfigService) {}

  getHealth(): HealthResponse {
    return {
      status: 'ok',
      service: 'starter-api',
      version: this.configService.get<string>('APP_VERSION') || 'unknown',
      timestamp: new Date().toISOString(),
    };
  }
}
