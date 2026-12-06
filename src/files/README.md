# Files Module

## Purpose

Stores file metadata in PostgreSQL and file content in either local filesystem storage or S3-compatible object storage.

## Responsibilities

- accept multipart uploads
- persist file metadata in the `File` Prisma model
- retrieve binary content by file UUID
- delete file content and metadata together

## Main Models

- `File`

## Endpoints

- `POST /api/v1/files`
- `GET /api/v1/files/:id`

The `:id` route param uses `ParseUUIDPipe`.

## DTOs And Validation

- `CreateFileDto`
  - internal metadata shape persisted after upload
  - populated from the uploaded multipart file rather than submitted directly by clients

## Authorization

- guarded by `RolesGuard`
- module-level permissions: `PERM_FILE_ALL` or `PERM_ALL`
- endpoint-specific permissions:
  - upload: `PERM_FILE_CREATE`
  - download: `PERM_FILE_READ`

## Dependencies

- `PrismaModule`
- `AwsS3Module`
- `ConfigService`

## Notes

- metadata IDs are UUID strings
- local storage path is controlled by `FILE_STORAGE_PATH`
- set `FILE_STORAGE=s3` to route binary operations through the reusable S3 module
- file permissions are now part of the seeded `PermissionEnum` set

## Testing

Use targeted module tests instead of full-suite runs:

```bash
npm run test:module -- src/files
```

## Example

Upload:

```http
POST /api/v1/files
Content-Type: multipart/form-data
```

The upload expects a multipart field named `file`.

Download:

```http
GET /api/v1/files/11111111-1111-1111-1111-111111111111
```
