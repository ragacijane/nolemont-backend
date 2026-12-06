import { buildDatabaseUrl } from './database-url';

describe('buildDatabaseUrl', () => {
  const originalEnv = {
    POSTGRES_HOST: process.env.POSTGRES_HOST,
    POSTGRES_PORT: process.env.POSTGRES_PORT,
    POSTGRES_USER: process.env.POSTGRES_USER,
    POSTGRES_PASSWORD: process.env.POSTGRES_PASSWORD,
    POSTGRES_DB: process.env.POSTGRES_DB,
    POSTGRES_SCHEMA: process.env.POSTGRES_SCHEMA,
  };

  afterEach(() => {
    for (const [key, value] of Object.entries(originalEnv)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  });

  it('should build a database url from discrete postgres env variables', () => {
    process.env.POSTGRES_HOST = 'db';
    process.env.POSTGRES_PORT = '5436';
    process.env.POSTGRES_USER = 'postgres';
    process.env.POSTGRES_PASSWORD = 'secret';
    process.env.POSTGRES_DB = 'revive';
    process.env.POSTGRES_SCHEMA = 'public';

    expect(buildDatabaseUrl()).toBe(
      'postgresql://postgres:secret@db:5436/revive?schema=public'
    );
  });

  it('should fall back to default host port and schema', () => {
    delete process.env.POSTGRES_HOST;
    delete process.env.POSTGRES_PORT;
    delete process.env.POSTGRES_SCHEMA;
    process.env.POSTGRES_USER = 'postgres';
    process.env.POSTGRES_PASSWORD = 'secret';
    process.env.POSTGRES_DB = 'revive';

    expect(buildDatabaseUrl()).toBe(
      'postgresql://postgres:secret@localhost:5432/revive?schema=public'
    );
  });
});
