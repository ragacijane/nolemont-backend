import { EnvironmentVariableKey } from '../enum/EnvironmentVariableKey';

const DEFAULT_POSTGRES_HOST = 'localhost';
const DEFAULT_POSTGRES_PORT = '5432';
const DEFAULT_POSTGRES_SCHEMA = 'public';

function getRequiredEnvValue(key: string) {
  const value = process.env[key];

  if (!value) {
    throw new Error(`Missing required database environment variable: ${key}`);
  }

  return value;
}

export function buildDatabaseUrl() {
  const host =
    process.env[EnvironmentVariableKey.POSTGRES_HOST] || DEFAULT_POSTGRES_HOST;
  const port =
    process.env[EnvironmentVariableKey.POSTGRES_PORT] || DEFAULT_POSTGRES_PORT;
  const schema =
    process.env[EnvironmentVariableKey.POSTGRES_SCHEMA] ||
    DEFAULT_POSTGRES_SCHEMA;

  const user = getRequiredEnvValue(EnvironmentVariableKey.POSTGRES_USER);
  const password = getRequiredEnvValue(
    EnvironmentVariableKey.POSTGRES_PASSWORD
  );
  const database = getRequiredEnvValue(EnvironmentVariableKey.POSTGRES_DB);

  const encodedUser = encodeURIComponent(user);
  const encodedPassword = encodeURIComponent(password);
  const encodedDatabase = encodeURIComponent(database);
  const encodedSchema = encodeURIComponent(schema);

  return `postgresql://${encodedUser}:${encodedPassword}@${host}:${port}/${encodedDatabase}?schema=${encodedSchema}`;
}
