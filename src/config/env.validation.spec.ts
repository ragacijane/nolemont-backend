import { validateEnv } from './env.validation';

describe('validateEnv', () => {
  function createValidEnv() {
    return {
      NODE_ENV: 'development',
      PORT: '3003',
      APP_VERSION: '1.0.0',
      LOG_DESTINATION: 'console',
      FILE_STORAGE: 'local',
      FILE_STORAGE_PATH: 'uploads',
      JWT_ACCESS_SECRET: 'access-secret',
      JWT_REFRESH_SECRET: 'refresh-secret',
      POSTGRES_USER: 'postgres',
      POSTGRES_PASSWORD: 'postgres',
      POSTGRES_DB: 'revive',
      POSTGRES_PORT: '5432',
    };
  }

  it('should accept a valid local-storage configuration', () => {
    expect(validateEnv(createValidEnv())).toEqual(createValidEnv());
  });

  it('should throw a readable error when required envs are missing', () => {
    expect(() =>
      validateEnv({
        NODE_ENV: 'development',
      })
    ).toThrowError(
      expect.objectContaining({
        message: expect.stringContaining('Environment validation failed:'),
      })
    );
  });

  it('should require S3 settings when FILE_STORAGE is s3', () => {
    expect(() =>
      validateEnv({
        ...createValidEnv(),
        FILE_STORAGE: 's3',
        FILE_STORAGE_PATH: '',
      })
    ).toThrowError(/AWS_S3_REGION is required/);
  });

  it('should require Bugsnag API key when bugsnag logger is enabled', () => {
    expect(() =>
      validateEnv({
        ...createValidEnv(),
        LOG_DESTINATION: 'bugsnag',
      })
    ).toThrowError(/BUGSNAG_API_KEY is required/);
  });

  it('should reject invalid ports', () => {
    expect(() =>
      validateEnv({
        ...createValidEnv(),
        POSTGRES_PORT: 'abc',
      })
    ).toThrowError(/POSTGRES_PORT must be a valid TCP port/);
  });
});
