import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  ObjectCannedACL,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import {
  HttpException,
  HttpStatus,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Readable } from 'stream';
import { I18N_KEYS } from 'src/i18n/i18n.keys';
import { I18nService } from 'src/i18n/i18n.service';
import { getAwsS3Config } from './aws-s3.config';

export type UploadObjectOptions = {
  key: string;
  contentType?: string;
  metadata?: Record<string, string>;
  acl?: ObjectCannedACL;
};

export type UploadedObjectResult = {
  bucket: string;
  key: string;
  eTag?: string;
  url?: string;
};

@Injectable()
export class AwsS3Service {
  private readonly logger = new Logger(AwsS3Service.name);
  private readonly client: S3Client;
  private readonly bucket: string;
  private readonly endpoint?: string;
  private readonly region: string;
  private readonly forcePathStyle: boolean;

  constructor(
    configService: ConfigService,
    private readonly i18nService: I18nService
  ) {
    const config = getAwsS3Config(configService);

    this.bucket = config.bucket;
    this.endpoint = config.endpoint;
    this.region = config.region;
    this.forcePathStyle = config.forcePathStyle;
    this.client = new S3Client({
      region: config.region,
      endpoint: config.endpoint,
      forcePathStyle: config.forcePathStyle,
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
      },
    });
  }

  async uploadFile(
    file: { buffer: Buffer; mimetype: string },
    key: string,
    options?: Omit<UploadObjectOptions, 'key' | 'body'>
  ): Promise<UploadedObjectResult> {
    return this.uploadBuffer(file.buffer, {
      key,
      contentType: file.mimetype,
      metadata: options?.metadata,
      acl: options?.acl,
    });
  }

  async uploadBuffer(
    buffer: Buffer,
    options: UploadObjectOptions
  ): Promise<UploadedObjectResult> {
    try {
      const result = await this.client.send(
        new PutObjectCommand({
          Bucket: this.bucket,
          Key: options.key,
          Body: buffer,
          ContentType: options.contentType,
          Metadata: options.metadata,
          ACL: options.acl,
        })
      );

      return {
        bucket: this.bucket,
        key: options.key,
        eTag: result.ETag,
        url: this.getPublicUrl(options.key),
      };
    } catch (error) {
      this.logger.error(
        this.i18nService.t(I18N_KEYS.errors.s3.upload_failed, {
          key: options.key,
        }),
        error
      );
      throw new InternalServerErrorException(
        this.i18nService.t(I18N_KEYS.errors.s3.upload_failed, {
          key: options.key,
        })
      );
    }
  }

  async downloadBuffer(key: string): Promise<Buffer> {
    try {
      const result = await this.client.send(
        new GetObjectCommand({
          Bucket: this.bucket,
          Key: key,
        })
      );

      if (!result.Body) {
        throw new HttpException(
          this.i18nService.t(I18N_KEYS.errors.s3.object_body_missing, { key }),
          HttpStatus.INTERNAL_SERVER_ERROR
        );
      }

      return streamToBuffer(result.Body as Readable);
    } catch (error) {
      if (isNotFoundError(error)) {
        throw new HttpException(
          this.i18nService.t(I18N_KEYS.errors.s3.object_not_found, { key }),
          404
        );
      }

      this.logger.error(
        this.i18nService.t(I18N_KEYS.errors.s3.download_failed, { key }),
        error
      );
      throw new InternalServerErrorException(
        this.i18nService.t(I18N_KEYS.errors.s3.download_failed, { key })
      );
    }
  }

  async deleteObject(key: string): Promise<void> {
    try {
      await this.client.send(
        new DeleteObjectCommand({
          Bucket: this.bucket,
          Key: key,
        })
      );
    } catch (error) {
      this.logger.error(
        this.i18nService.t(I18N_KEYS.errors.s3.delete_failed, { key }),
        error
      );
      throw new InternalServerErrorException(
        this.i18nService.t(I18N_KEYS.errors.s3.delete_failed, { key })
      );
    }
  }

  async objectExists(key: string): Promise<boolean> {
    try {
      await this.client.send(
        new HeadObjectCommand({
          Bucket: this.bucket,
          Key: key,
        })
      );
      return true;
    } catch (error) {
      if (isNotFoundError(error)) {
        return false;
      }

      this.logger.error(
        this.i18nService.t(I18N_KEYS.errors.s3.check_failed, { key }),
        error
      );
      throw new InternalServerErrorException(
        this.i18nService.t(I18N_KEYS.errors.s3.check_failed, { key })
      );
    }
  }

  async listObjects(prefix?: string): Promise<string[]> {
    try {
      const result = await this.client.send(
        new ListObjectsV2Command({
          Bucket: this.bucket,
          Prefix: prefix,
        })
      );

      return result.Contents?.map(item => item.Key).filter(Boolean) as string[];
    } catch (error) {
      this.logger.error(
        `${this.i18nService.t(I18N_KEYS.errors.s3.list_failed)} Prefix: "${prefix ?? ''}".`,
        error
      );
      throw new InternalServerErrorException(
        this.i18nService.t(I18N_KEYS.errors.s3.list_failed)
      );
    }
  }

  async createPresignedUploadUrl(
    key: string,
    contentType?: string,
    expiresIn = 900
  ): Promise<string> {
    return getSignedUrl(
      this.client,
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        ContentType: contentType,
      }),
      { expiresIn }
    );
  }

  async createPresignedDownloadUrl(
    key: string,
    expiresIn = 900
  ): Promise<string> {
    return getSignedUrl(
      this.client,
      new GetObjectCommand({
        Bucket: this.bucket,
        Key: key,
      }),
      { expiresIn }
    );
  }

  getPublicUrl(key: string): string | undefined {
    if (!key) {
      return undefined;
    }

    if (this.endpoint) {
      const normalizedEndpoint = this.endpoint.replace(/\/$/, '');
      if (this.forcePathStyle) {
        return `${normalizedEndpoint}/${this.bucket}/${key}`;
      }

      return `${normalizedEndpoint}/${key}`;
    }

    return `https://${this.bucket}.s3.${this.region}.amazonaws.com/${key}`;
  }
}

async function streamToBuffer(stream: Readable): Promise<Buffer> {
  const chunks: Buffer[] = [];

  for await (const chunk of stream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }

  return Buffer.concat(chunks);
}

function isNotFoundError(error: unknown): boolean {
  if (!error || typeof error !== 'object') {
    return false;
  }

  const maybeError = error as {
    name?: string;
    $metadata?: { httpStatusCode?: number };
  };

  return (
    maybeError.name === 'NotFound' ||
    maybeError.name === 'NoSuchKey' ||
    maybeError.$metadata?.httpStatusCode === 404
  );
}
