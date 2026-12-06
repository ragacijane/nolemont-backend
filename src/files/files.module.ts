import { Module } from '@nestjs/common';
import { AwsS3Module } from 'src/aws-s3/aws-s3.module';
import { PrismaModule } from 'src/prisma/prisma.module';
import { FileController } from './files.controller';
import { FilesService } from './files.service';
import { FilesStorage } from './files.storage';
import { FilesRepository } from './files.repository';
import { FilesHelper } from './files.helper';

@Module({
  controllers: [FileController],
  imports: [PrismaModule, AwsS3Module],
  providers: [FilesService, FilesStorage, FilesRepository, FilesHelper],
  exports: [FilesService, FilesRepository],
})
export class FilesModule {}
