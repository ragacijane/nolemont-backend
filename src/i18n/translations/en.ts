export const enTranslations = {
  common: {
    response: {
      ok: 'Successful response.',
      created: 'Resource created successfully.',
    },
  },
  errors: {
    http: {
      bad_request: 'Bad Request.',
      unauthorized: 'Unauthorized.',
      forbidden: 'Forbidden.',
      not_found: 'Not Found.',
      internal_server_error: 'Internal Server Error.',
    },
    validation: {
      failed: 'Validation failed for one or more fields.',
    },
    server: {
      unexpected: 'Unexpected server error.',
    },
    auth: {
      invalid_credentials: 'Invalid email or password.',
      incorrect_password: 'The password is incorrect.',
      refresh_token_missing: 'There is no existing refresh token.',
      refresh_token_mismatch: 'Refresh token mismatch.',
      refresh_token_or_user_id_missing: 'Missing refresh token or user ID.',
      credentials_missing: 'Authentication credentials were not provided.',
      forbidden_resource: 'You do not have permission to access this resource.',
    },
    users: {
      email_already_exists: 'User with email: {{email}} already exists.',
      not_found_by_id: "User with id: {{id}} doesn't exist.",
      not_found_by_email: "User with email: {{email}} doesn't exist.",
    },
    roles: {
      already_exists_by_name: 'Role with name: {{name}} already exists.',
      not_found_by_id: "Role with id: {{id}} doesn't exist.",
    },
    locations: {
      not_found_by_id: "Location with id: {{id}} doesn't exist.",
      already_exists_by_code: 'Location with code: {{code}} already exists.',
      in_use:
        'Location with id: {{id}} is still referenced by stock, serial numbers, transfers or prefills and cannot be deleted.',
    },
    files: {
      not_found_by_id: "File with id: {{id}} doesn't exist.",
      delete_from_filesystem_failed:
        'Could not delete file from filesystem: {{fileName}}',
    },
    s3: {
      upload_failed: 'Failed to upload object "{{key}}" to S3.',
      object_body_missing:
        'Object "{{key}}" was found but has no readable body.',
      object_not_found: 'Object "{{key}}" does not exist in S3.',
      download_failed: 'Failed to download object "{{key}}" from S3.',
      delete_failed: 'Failed to delete object "{{key}}" from S3.',
      check_failed: 'Failed to check object "{{key}}" in S3.',
      list_failed: 'Failed to list S3 objects.',
    },
  },
  validation: {
    common: {
      is_not_empty: '{{property}} should not be empty.',
      is_email: '{{property}} must be a valid email.',
      is_uuid: '{{property}} must be a valid UUID.',
      is_string: '{{property}} must be a string.',
      is_array: '{{property}} must be an array.',
      array_not_empty: '{{property}} should not be an empty array.',
      is_enum: 'Each value in {{property}} must be a valid enum value.',
      is_object: '{{property}} must be an object.',
      is_int: '{{property}} must be an integer number.',
      is_number: '{{property}} must be a number.',
      min: '{{property}} must not be less than {{constraints.0}}.',
      is_date_string: '{{property}} must be a valid ISO 8601 date string.',
    },
  },
} as const;
