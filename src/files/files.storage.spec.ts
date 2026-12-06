import { Test } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { HttpException } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { AwsS3Service } from 'src/aws-s3/aws-s3.service';
import { I18nService } from 'src/i18n/i18n.service';
import { FilesStorage } from './files.storage';

jest.mock('fs', () => ({
  promises: {
    writeFile: jest.fn(),
    readFile: jest.fn(),
    access: jest.fn(),
    mkdir: jest.fn(),
    unlink: jest.fn(),
  },
  constants: {
    F_OK: 'F_OK',
  },
}));

const mockConfigService = {
  get: jest.fn(),
  getOrThrow: jest.fn(),
};

const mockAwsS3Service = {
  uploadBuffer: jest.fn(),
  downloadBuffer: jest.fn(),
  deleteObject: jest.fn(),
};

describe('FilesStorage', () => {
  let fileStorage: FilesStorage;
  const mockBuffer = Buffer.from('test content');

  beforeEach(async () => {
    mockConfigService.get.mockImplementation(key =>
      key === 'FILE_STORAGE' ? 'local' : 'defaultPath'
    );

    const moduleRef = await Test.createTestingModule({
      providers: [
        FilesStorage,
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
        {
          provide: AwsS3Service,
          useValue: mockAwsS3Service,
        },
        I18nService,
      ],
    }).compile();

    fileStorage = moduleRef.get<FilesStorage>(FilesStorage);
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  describe('ensureDirectoryExists', () => {
    it('should not create a directory if it already exists', async () => {
      (fs.promises.access as jest.Mock).mockResolvedValue(undefined);
      await fileStorage.ensureDirectoryExists();
      expect(fs.promises.mkdir).not.toHaveBeenCalled();
    });

    it('should create a directory if it does not exist', async () => {
      (fs.promises.access as jest.Mock).mockRejectedValue(
        new Error('No directory')
      );
      await fileStorage.ensureDirectoryExists();
      expect(fs.promises.mkdir).toHaveBeenCalledWith(expect.any(String), {
        recursive: true,
      });
    });
  });

  describe('storeFile', () => {
    it('should ensure directory exists and write the file', async () => {
      const fileName = 'test.txt';
      const mockFilePath = path.join('defaultPath', fileName);

      await fileStorage.storeFile(mockBuffer, fileName);

      expect(fs.promises.writeFile).toHaveBeenCalledWith(
        mockFilePath,
        mockBuffer
      );
    });
  });

  describe('retrieveFile', () => {
    it('should read the file from the correct path', async () => {
      const fileName = 'test.txt';
      const mockFilePath = path.join('defaultPath', fileName);
      const mockReturnedBuffer = Buffer.from('returned content');

      (fs.promises.readFile as jest.Mock).mockResolvedValue(mockReturnedBuffer);

      const result = await fileStorage.retrieveFile(fileName);

      expect(result).toEqual(mockReturnedBuffer);
      expect(fs.promises.readFile).toHaveBeenCalledWith(mockFilePath);
    });
  });

  describe('deleteFile', () => {
    const fileName = 'test.txt';
    const mockFilePath = path.join('defaultPath', fileName);

    it('should delete the file', async () => {
      (fs.promises.unlink as jest.Mock).mockResolvedValue(undefined);

      await fileStorage.deleteFile(fileName);

      expect(fs.promises.unlink).toHaveBeenCalledWith(mockFilePath);
    });

    it('should throw an HttpException if the file cannot be deleted', async () => {
      const errorMessage = 'Could not delete file';
      (fs.promises.unlink as jest.Mock).mockRejectedValue(
        new Error(errorMessage)
      );

      await expect(fileStorage.deleteFile(fileName)).rejects.toThrow(
        HttpException
      );

      expect(fs.promises.unlink).toHaveBeenCalledWith(mockFilePath);
    });
  });

  describe('s3 storage', () => {
    beforeEach(() => {
      mockConfigService.get.mockImplementation(key =>
        key === 'FILE_STORAGE' ? 's3' : 'defaultPath'
      );
    });

    it('should upload a file to S3 when FILE_STORAGE is s3', async () => {
      await fileStorage.storeFile(mockBuffer, 'test.txt');

      expect(mockAwsS3Service.uploadBuffer).toHaveBeenCalledWith(mockBuffer, {
        key: 'test.txt',
      });
      expect(fs.promises.writeFile).not.toHaveBeenCalled();
    });

    it('should download a file from S3 when FILE_STORAGE is s3', async () => {
      mockAwsS3Service.downloadBuffer.mockResolvedValue(mockBuffer);

      const result = await fileStorage.retrieveFile('test.txt');

      expect(result).toEqual(mockBuffer);
      expect(mockAwsS3Service.downloadBuffer).toHaveBeenCalledWith('test.txt');
    });

    it('should delete a file from S3 when FILE_STORAGE is s3', async () => {
      await fileStorage.deleteFile('test.txt');

      expect(mockAwsS3Service.deleteObject).toHaveBeenCalledWith('test.txt');
      expect(fs.promises.unlink).not.toHaveBeenCalled();
    });
  });
});
