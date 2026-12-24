import { Module } from '@nestjs/common';
import { CatalogModule } from 'src/catalog/catalog.module';
import { FilesModule } from 'src/files/files.module';
import { PrismaModule } from 'src/prisma/prisma.module';
import { ArticlesController } from './articles.controller';
import { ArticlesRepository } from './articles.repository';
import { ArticlesService } from './articles.service';

@Module({
  controllers: [ArticlesController],
  imports: [PrismaModule, CatalogModule, FilesModule],
  providers: [ArticlesRepository, ArticlesService],
  exports: [ArticlesRepository],
})
export class ArticlesModule {}
