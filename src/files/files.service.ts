import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { File } from '@prisma/client';
import { I18N_KEYS } from 'src/i18n/i18n.keys';
import { I18nService } from 'src/i18n/i18n.service';
import { PrismaServiceTransaction } from 'src/types/prisma-transaction';
import { CreateFileDto } from './dto/create-file.dto';
import { FilesStorage } from './files.storage';
import { FilesRepository } from './files.repository';

@Injectable()
export class FilesService {
  constructor(
    private readonly repository: FilesRepository,
    private readonly fileStorage: FilesStorage,
    private readonly i18nService: I18nService
  ) {}

  async saveFile(file: any, tx?: PrismaServiceTransaction): Promise<File> {
    const fileMeta: CreateFileDto = {
      name: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
      private: false,
    };
    const createdFile = await this.repository.createFile(fileMeta, tx);

    await this.fileStorage.storeFile(file.buffer, createdFile.id);

    return createdFile;
  }

  async getFile(id: string): Promise<{ fileMeta: File; fileContent: Buffer }> {
    const file = await this.repository.getFileById(id);

    if (!file) {
      throw new HttpException(
        this.i18nService.t(I18N_KEYS.errors.files.not_found_by_id, { id }),
        HttpStatus.NOT_FOUND
      );
    }

    const fileBuffer = await this.fileStorage.retrieveFile(id);

    return {
      fileMeta: file,
      fileContent: fileBuffer,
    };
  }

  async deleteFile(id: string): Promise<void> {
    const file = await this.repository.getFileById(id);

    if (!file) {
      throw new HttpException(
        this.i18nService.t(I18N_KEYS.errors.files.not_found_by_id, { id }),
        HttpStatus.NOT_FOUND
      );
    }

    await this.fileStorage.deleteFile(file.id);
    await this.repository.deleteFileById(id);
  }
}
