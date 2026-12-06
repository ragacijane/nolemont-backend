import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';

describe('AppController', () => {
  let appController: AppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        AppService,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn().mockReturnValue('1.0.0'),
          },
        },
      ],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('health', () => {
    it('should return application health payload', () => {
      expect(appController.getHealth()).toEqual({
        status: 'ok',
        service: 'starter-api',
        version: '1.0.0',
        timestamp: expect.any(String),
      });
    });

    it('should return the same payload for the gethealth alias', () => {
      expect(appController.getHealthAlias()).toEqual({
        status: 'ok',
        service: 'starter-api',
        version: '1.0.0',
        timestamp: expect.any(String),
      });
    });
  });
});
