import { Module } from '@nestjs/common';
import { ArticlesModule } from 'src/articles/articles.module';
import { LocationsModule } from 'src/locations/locations.module';
import { PrismaModule } from 'src/prisma/prisma.module';
import { TransfersController } from './transfers.controller';
import { TransfersService } from './transfers.service';

@Module({
  controllers: [TransfersController],
  imports: [PrismaModule, ArticlesModule, LocationsModule],
  providers: [TransfersService],
})
export class TransfersModule {}
