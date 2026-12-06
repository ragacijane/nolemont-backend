import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';
import * as path from 'path';
import { AwsS3Service } from 'src/aws-s3/aws-s3.service';
import { shouldUseS3Storage } from 'src/aws-s3/aws-s3.config';
import { EnvironmentVariableKey } from 'src/enum/EnvironmentVariableKey';
import { I18N_KEYS } from 'src/i18n/i18n.keys';
import { I18nService } from 'src/i18n/i18n.service';

@Injectable()
export class FilesStorage {
  private storagePath: string;

  constructor(
    private readonly configService: ConfigService,
    private readonly awsS3Service: AwsS3Service,
    private readonly i18nService: I18nService
  ) {
    this.storagePath =
      this.configService.get<string>(
        EnvironmentVariableKey.FILE_STORAGE_PATH
      ) || 'uploads';
  }

  async ensureDirectoryExists(): Promise<void> {
    try {
      await fs.promises.access(this.storagePath, fs.constants.F_OK);
    } catch {
      await fs.promises.mkdir(this.storagePath, { recursive: true });
    }
  }

  async storeFile(buffer: Buffer, fileName: string): Promise<void> {
    if (shouldUseS3Storage(this.configService)) {
      await this.awsS3Service.uploadBuffer(buffer, {
        key: fileName,
      });
      return;
    }

    await this.ensureDirectoryExists();
    const filePath = path.join(this.storagePath, fileName);
    await fs.promises.writeFile(filePath, buffer);
  }

  async retrieveFile(fileName: string): Promise<Buffer> {
    if (shouldUseS3Storage(this.configService)) {
      return this.awsS3Service.downloadBuffer(fileName);
    }

    const filePath = path.join(this.storagePath, fileName);
    return await fs.promises.readFile(filePath);
  }

  async deleteFile(fileName: string): Promise<void> {
    if (shouldUseS3Storage(this.configService)) {
      await this.awsS3Service.deleteObject(fileName);
      return;
    }

    const filePath = path.join(this.storagePath, fileName);
    try {
      await fs.promises.unlink(filePath);
    } catch {
      throw new HttpException(
        this.i18nService.t(
          I18N_KEYS.errors.files.delete_from_filesystem_failed,
          {
            fileName,
          }
        ),
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }
}
