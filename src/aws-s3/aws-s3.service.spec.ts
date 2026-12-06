import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { ConfigService } from '@nestjs/config';
import { I18nService } from 'src/i18n/i18n.service';
import { Readable } from 'stream';
import { AwsS3Service } from './aws-s3.service';

const mockSend = jest.fn();

jest.mock('@aws-sdk/client-s3', () => {
  const actual = jest.requireActual('@aws-sdk/client-s3');

  return {
    ...actual,
    S3Client: jest.fn().mockImplementation(() => ({
      send: mockSend,
    })),
  };
});

jest.mock('@aws-sdk/s3-request-presigner', () => ({
  getSignedUrl: jest.fn().mockResolvedValue('https://signed-url.test'),
}));

describe('AwsS3Service', () => {
  let service: AwsS3Service;

  const mockConfigService = {
    get: jest.fn((key: string) => {
      const values: Record<string, string> = {
        FILE_STORAGE: 's3',
        AWS_S3_ENDPOINT: 'https://s3.example.com',
        AWS_S3_FORCE_PATH_STYLE: 'true',
      };

      return values[key];
    }),
    getOrThrow: jest.fn((key: string) => {
      const values: Record<string, string> = {
        AWS_S3_REGION: 'eu-central-1',
        AWS_S3_BUCKET: 'bucket-name',
        AWS_ACCESS_KEY_ID: 'access-key',
        AWS_SECRET_ACCESS_KEY: 'secret-key',
      };

      return values[key];
    }),
  } as unknown as ConfigService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AwsS3Service(mockConfigService, new I18nService());
  });

  it('creates an S3 client with configured credentials', () => {
    expect(S3Client).toHaveBeenCalled();
  });

  it('uploads a buffer and returns metadata', async () => {
    mockSend.mockResolvedValue({ ETag: 'etag-value' });

    const result = await service.uploadBuffer(Buffer.from('hello'), {
      key: 'files/object.txt',
      contentType: 'text/plain',
    });

    expect(mockSend).toHaveBeenCalledWith(expect.any(PutObjectCommand));
    expect(result).toEqual({
      bucket: 'bucket-name',
      key: 'files/object.txt',
      eTag: 'etag-value',
      url: 'https://s3.example.com/bucket-name/files/object.txt',
    });
  });

  it('downloads an object body into a buffer', async () => {
    mockSend.mockResolvedValue({
      Body: Readable.from([Buffer.from('payload')]),
    });

    const result = await service.downloadBuffer('files/object.txt');

    expect(mockSend).toHaveBeenCalledWith(expect.any(GetObjectCommand));
    expect(result.toString()).toBe('payload');
  });

  it('deletes an object', async () => {
    mockSend.mockResolvedValue({});

    await service.deleteObject('files/object.txt');

    expect(mockSend).toHaveBeenCalledWith(expect.any(DeleteObjectCommand));
  });

  it('checks object existence', async () => {
    mockSend.mockResolvedValue({});

    await expect(service.objectExists('files/object.txt')).resolves.toBe(true);
    expect(mockSend).toHaveBeenCalledWith(expect.any(HeadObjectCommand));
  });

  it('lists object keys by prefix', async () => {
    mockSend.mockResolvedValue({
      Contents: [{ Key: 'files/a.txt' }, { Key: 'files/b.txt' }],
    });

    await expect(service.listObjects('files/')).resolves.toEqual([
      'files/a.txt',
      'files/b.txt',
    ]);
    expect(mockSend).toHaveBeenCalledWith(expect.any(ListObjectsV2Command));
  });
});
