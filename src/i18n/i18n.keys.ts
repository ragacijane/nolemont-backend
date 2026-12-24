export const I18N_KEYS = {
  common: {
    response: {
      ok: 'common.response.ok',
      created: 'common.response.created',
    },
  },
  errors: {
    http: {
      bad_request: 'errors.http.bad_request',
      unauthorized: 'errors.http.unauthorized',
      forbidden: 'errors.http.forbidden',
      not_found: 'errors.http.not_found',
      conflict: 'errors.http.conflict',
      payload_too_large: 'errors.http.payload_too_large',
      internal_server_error: 'errors.http.internal_server_error',
    },
    validation: {
      failed: 'errors.validation.failed',
    },
    server: {
      unexpected: 'errors.server.unexpected',
    },
    auth: {
      invalid_credentials: 'errors.auth.invalid_credentials',
      incorrect_password: 'errors.auth.incorrect_password',
      refresh_token_missing: 'errors.auth.refresh_token_missing',
      refresh_token_mismatch: 'errors.auth.refresh_token_mismatch',
      refresh_token_or_user_id_missing:
        'errors.auth.refresh_token_or_user_id_missing',
      credentials_missing: 'errors.auth.credentials_missing',
      forbidden_resource: 'errors.auth.forbidden_resource',
    },
    users: {
      email_already_exists: 'errors.users.email_already_exists',
      not_found_by_id: 'errors.users.not_found_by_id',
      not_found_by_email: 'errors.users.not_found_by_email',
      has_records: 'errors.users.has_records',
      own_account: 'errors.users.own_account',
    },
    roles: {
      already_exists_by_name: 'errors.roles.already_exists_by_name',
      not_found_by_id: 'errors.roles.not_found_by_id',
    },
    locations: {
      not_found_by_id: 'errors.locations.not_found_by_id',
      already_exists_by_code: 'errors.locations.already_exists_by_code',
      in_use: 'errors.locations.in_use',
      central_warehouse: 'errors.locations.central_warehouse',
      cannot_close: 'errors.locations.cannot_close',
    },
    catalog: {
      not_found: 'errors.catalog.not_found',
      already_exists: 'errors.catalog.already_exists',
      in_use: 'errors.catalog.in_use',
      invalid_reference: 'errors.catalog.invalid_reference',
    },
    articles: {
      not_found: 'errors.articles.not_found',
      already_exists: 'errors.articles.already_exists',
      model_exists: 'errors.articles.model_exists',
      has_transfers: 'errors.articles.has_transfers',
      invalid_image: 'errors.articles.invalid_image',
      quantity_required: 'errors.articles.quantity_required',
      serial_numbers_required: 'errors.articles.serial_numbers_required',
      serial_number_exists: 'errors.articles.serial_number_exists',
      serial_number_not_found: 'errors.articles.serial_number_not_found',
    },
    transfers: {
      same_location: 'errors.transfers.same_location',
      pieces_required: 'errors.transfers.pieces_required',
      not_enough_stock: 'errors.transfers.not_enough_stock',
      destination_closed: 'errors.transfers.destination_closed',
      article_or_location_not_found:
        'errors.transfers.article_or_location_not_found',
    },
    delivery_notes: {
      not_found: 'errors.delivery_notes.not_found',
      transfers_not_found: 'errors.delivery_notes.transfers_not_found',
      already_on_note: 'errors.delivery_notes.already_on_note',
      mixed_routes: 'errors.delivery_notes.mixed_routes',
    },
    files: {
      not_found_by_id: 'errors.files.not_found_by_id',
      delete_from_filesystem_failed:
        'errors.files.delete_from_filesystem_failed',
    },
    s3: {
      upload_failed: 'errors.s3.upload_failed',
      object_body_missing: 'errors.s3.object_body_missing',
      object_not_found: 'errors.s3.object_not_found',
      download_failed: 'errors.s3.download_failed',
      delete_failed: 'errors.s3.delete_failed',
      check_failed: 'errors.s3.check_failed',
      list_failed: 'errors.s3.list_failed',
    },
  },
  validation: {
    common: {
      is_not_empty: 'validation.common.is_not_empty',
      is_email: 'validation.common.is_email',
      is_uuid: 'validation.common.is_uuid',
      is_string: 'validation.common.is_string',
      is_array: 'validation.common.is_array',
      array_not_empty: 'validation.common.array_not_empty',
      is_enum: 'validation.common.is_enum',
      is_object: 'validation.common.is_object',
      is_int: 'validation.common.is_int',
      is_number: 'validation.common.is_number',
      min: 'validation.common.min',
      max: 'validation.common.max',
      is_image_path: 'validation.common.is_image_path',
      is_date_string: 'validation.common.is_date_string',
    },
  },
} as const;
