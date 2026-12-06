import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { AccessTokenGuard } from './auth/guards/accessToken.guard';
import { authCookieParserMiddleware } from './auth/middleware/auth-cookie-parser.middleware';
import { AppModule } from './app.module';
import { EnvironmentVariableKey } from './enum/EnvironmentVariableKey';
import { createCorsOriginResolver } from './config/cors-origin-resolver';
import { createGlobalValidationPipe } from './exception/create-global-validation-pipe';
import { setupSwagger } from './swagger/setup-swagger';

const API_PREFIX = 'api/v1';

export async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);
  const accessTokenGuard = app.get(AccessTokenGuard);
  const port = Number(configService.get('PORT') || 3003);

  app.use(authCookieParserMiddleware);
  app.useGlobalGuards(accessTokenGuard);
  app.setGlobalPrefix(API_PREFIX);

  setupSwagger(app, configService);

  app.enableCors({
    credentials: true,
    origin: createCorsOriginResolver(
      configService.get<string>(EnvironmentVariableKey.CORS_ALLOWED_ORIGINS)
    ),
  });

  app.useGlobalPipes(createGlobalValidationPipe(app));

  await app.listen(port, '0.0.0.0');
}
