import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { DeliveryNotesController } from './delivery-notes.controller';
import { DeliveryNotesService } from './delivery-notes.service';

@Module({
  controllers: [DeliveryNotesController],
  imports: [PrismaModule],
  providers: [DeliveryNotesService],
})
export class DeliveryNotesModule {}
