import { EnvironmentVariableKey } from 'src/enum/EnvironmentVariableKey';
import { LogDestination } from 'src/enum/LogDestination';

const APP_ENVIRONMENTS = ['local', 'dev', 'staging', 'production'] as const;
const FILE_STORAGES = ['local', 's3'] as const;
const NODE_ENVIRONMENTS = ['development', 'test', 'production'] as const;

type EnvMap = Record<string, unknown>;

function getStringValue(config: EnvMap, key: string) {
  const value = config[key];

  if (typeof value !== 'string') {
    return '';
  }

  return value.trim();
}

function requireEnv(config: EnvMap, key: string, errors: string[]) {
  if (!getStringValue(config, key)) {
    errors.push(`${key} is required.`);
  }
}

function validateEnumValue(
  config: EnvMap,
  key: string,
  allowedValues: readonly string[],
  errors: string[],
  isRequired = true
) {
  const value = getStringValue(config, key);

  if (!value) {
    if (isRequired) {
      errors.push(`${key} is required.`);
    }
    return;
  }

  if (!allowedValues.includes(value)) {
    errors.push(
      `${key} must be one of: ${allowedValues.join(', ')}. Received: ${value}`
    );
  }
}

function validatePort(config: EnvMap, key: string, errors: string[]) {
  const value = getStringValue(config, key);

  if (!value) {
    return;
  }

  const numericPort = Number(value);

  if (
    !Number.isInteger(numericPort) ||
    numericPort <= 0 ||
    numericPort > 65535
  ) {
    errors.push(`${key} must be a valid TCP port. Received: ${value}`);
  }
}

function validateBooleanString(config: EnvMap, key: string, errors: string[]) {
  const value = getStringValue(config, key);

  if (!value) {
    return;
  }

  if (!['true', 'false'].includes(value.toLowerCase())) {
    errors.push(`${key} must be "true" or "false". Received: ${value}`);
  }
}

export function validateEnv(config: EnvMap) {
  const errors: string[] = [];

  validateEnumValue(config, 'NODE_ENV', NODE_ENVIRONMENTS, errors);
  validateEnumValue(
    config,
    EnvironmentVariableKey.APP_ENVIRONMENT,
    APP_ENVIRONMENTS,
    errors,
    false
  );
  requireEnv(config, 'APP_VERSION', errors);
  requireEnv(config, EnvironmentVariableKey.JWT_ACCESS_SECRET, errors);
  requireEnv(config, EnvironmentVariableKey.JWT_REFRESH_SECRET, errors);
  validateEnumValue(
    config,
    EnvironmentVariableKey.LOG_DESTINATION,
    Object.values(LogDestination),
    errors
  );
  validateEnumValue(
    config,
    EnvironmentVariableKey.FILE_STORAGE,
    FILE_STORAGES,
    errors
  );

  requireEnv(config, EnvironmentVariableKey.POSTGRES_USER, errors);
  requireEnv(config, EnvironmentVariableKey.POSTGRES_PASSWORD, errors);
  requireEnv(config, EnvironmentVariableKey.POSTGRES_DB, errors);
  requireEnv(config, 'PORT', errors);
  validatePort(config, EnvironmentVariableKey.POSTGRES_PORT, errors);
  validatePort(config, 'PORT', errors);

  const fileStorage = getStringValue(
    config,
    EnvironmentVariableKey.FILE_STORAGE
  );
  const logDestination = getStringValue(
    config,
    EnvironmentVariableKey.LOG_DESTINATION
  );

  validateBooleanString(config, EnvironmentVariableKey.COOKIE_SECURE, errors);

  if (fileStorage === 'local') {
    requireEnv(config, EnvironmentVariableKey.FILE_STORAGE_PATH, errors);
  }

  if (fileStorage === 's3') {
    requireEnv(config, EnvironmentVariableKey.AWS_S3_REGION, errors);
    requireEnv(config, EnvironmentVariableKey.AWS_S3_BUCKET, errors);
    requireEnv(config, EnvironmentVariableKey.AWS_ACCESS_KEY_ID, errors);
    requireEnv(config, EnvironmentVariableKey.AWS_SECRET_ACCESS_KEY, errors);
    validateBooleanString(
      config,
      EnvironmentVariableKey.AWS_S3_FORCE_PATH_STYLE,
      errors
    );
  }

  if (logDestination === LogDestination.BUGSNAG) {
    requireEnv(config, EnvironmentVariableKey.BUGSNAG_API_KEY, errors);
  }

  if (errors.length > 0) {
    throw new Error(
      [
        'Environment validation failed:',
        ...errors.map(error => `- ${error}`),
      ].join('\n')
    );
  }

  return config;
}
