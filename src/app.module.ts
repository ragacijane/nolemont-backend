import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { LoggerModule } from './logger/logger.module';
import { ExceptionHandler } from './exception/exception-handler/exception-handler.module';
import { UsersModule } from './users/users.module';
import { RolesModule } from './roles/roles.module';
import { ArticlesModule } from './articles/articles.module';
import { CatalogModule } from './catalog/catalog.module';
import { DeliveryNotesModule } from './delivery-notes/delivery-notes.module';
import { TransfersModule } from './transfers/transfers.module';
import { LocationsModule } from './locations/locations.module';
import { AuthModule } from './auth/auth.module';
import { AwsS3Module } from './aws-s3/aws-s3.module';
import { FilesModule } from './files/files.module';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { validateEnv } from './config/env.validation';
import { I18nModule } from './i18n/i18n.module';
import { ConsoleLogger } from './logger/console-logger/console-logger';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    I18nModule,
    PrismaModule,
    LoggerModule,
    ExceptionHandler,
    UsersModule,
    RolesModule,
    AuthModule,
    AwsS3Module,
    FilesModule,
    LocationsModule,
    CatalogModule,
    ArticlesModule,
    TransfersModule,
    DeliveryNotesModule,
  ],
  controllers: [AppController],
  providers: [AppService, ConsoleLogger],
})
export class AppModule {}
