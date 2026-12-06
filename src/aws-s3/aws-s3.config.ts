import { ConfigService } from '@nestjs/config';
import { EnvironmentVariableKey } from 'src/enum/EnvironmentVariableKey';

export type AwsS3Config = {
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
  endpoint?: string;
  forcePathStyle: boolean;
};

export function shouldUseS3Storage(configService: ConfigService): boolean {
  return (
    configService.get<string>(EnvironmentVariableKey.FILE_STORAGE) === 's3'
  );
}

export function getAwsS3Config(configService: ConfigService): AwsS3Config {
  return {
    region: configService.getOrThrow<string>(
      EnvironmentVariableKey.AWS_S3_REGION
    ),
    bucket: configService.getOrThrow<string>(
      EnvironmentVariableKey.AWS_S3_BUCKET
    ),
    accessKeyId: configService.getOrThrow<string>(
      EnvironmentVariableKey.AWS_ACCESS_KEY_ID
    ),
    secretAccessKey: configService.getOrThrow<string>(
      EnvironmentVariableKey.AWS_SECRET_ACCESS_KEY
    ),
    endpoint: configService.get<string>(EnvironmentVariableKey.AWS_S3_ENDPOINT),
    forcePathStyle:
      configService.get<string>(
        EnvironmentVariableKey.AWS_S3_FORCE_PATH_STYLE
      ) === 'true',
  };
}
