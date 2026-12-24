import { Module } from '@nestjs/common';
import { LocationsModule } from 'src/locations/locations.module';
import { PrismaModule } from 'src/prisma/prisma.module';
import { DeliveryNotesController } from './delivery-notes.controller';
import { DeliveryNotesService } from './delivery-notes.service';

@Module({
  controllers: [DeliveryNotesController],
  imports: [PrismaModule, LocationsModule],
  providers: [DeliveryNotesService],
})
export class DeliveryNotesModule {}
