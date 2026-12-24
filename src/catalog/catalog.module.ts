import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { ArticlePrefillsController } from './article-prefills.controller';
import { ArticlePrefillsService } from './article-prefills.service';
import { CatalogController } from './catalog.controller';
import { CatalogService } from './catalog.service';

@Module({
  controllers: [CatalogController, ArticlePrefillsController],
  imports: [PrismaModule],
  providers: [CatalogService, ArticlePrefillsService],
  exports: [CatalogService],
})
export class CatalogModule {}
