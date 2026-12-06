# UUID Migration Strategy

The migration in `20260626120000_uuid_ids_s3` is a fresh-install baseline for databases that have not been initialized yet.

For an existing database that still uses integer IDs, a direct `ALTER COLUMN ... TYPE uuid` migration is not safe because:

- current foreign keys (`users.role_id` and the implicit many-to-many join table) point to integer primary keys
- existing application clients may still send numeric IDs
- row identity must be preserved across related tables during the cutover

Recommended staged migration strategy for production data:

1. Add parallel UUID columns to `users`, `roles`, `permissions`, and every related join/foreign-key table.
2. Backfill UUID values for all existing rows.
3. Backfill all foreign keys by joining old integer IDs to the new UUID columns.
4. Deploy application code that reads and writes UUIDs only.
5. Validate row counts, foreign-key integrity, and API compatibility.
6. Swap primary keys and foreign keys to the UUID columns.
7. Remove legacy integer columns after verification and rollback window expiry.

For local development or empty databases, use the baseline migration directly.
