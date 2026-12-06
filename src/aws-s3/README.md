# AWS S3 Module

## Purpose

Provides a reusable S3-compatible service layer for uploads, downloads, signed URLs, object existence checks, and deletion.

## Responsibilities

- initialize an AWS SDK v3 `S3Client` from `ConfigService`
- upload buffers and uploaded files
- download object bodies as `Buffer`
- create presigned upload and download URLs
- generate public URLs when applicable
- delete objects
- check object existence
- list object keys by prefix

## Main Interfaces

- `AwsS3Service`
- `UploadObjectOptions`
- `UploadedObjectResult`
- `PresignedUrlOptionsDto`

## Exposed API

- `uploadFile(file, key, options?)`
- `uploadBuffer(buffer, options)`
- `downloadBuffer(key)`
- `createPresignedUploadUrl(key, contentType?, expiresIn?)`
- `createPresignedDownloadUrl(key, expiresIn?)`
- `deleteObject(key)`
- `objectExists(key)`
- `listObjects(prefix?)`
- `getPublicUrl(key)`

## Configuration

- `AWS_S3_REGION`
- `AWS_S3_BUCKET`
- `AWS_ACCESS_KEY_ID`
- `AWS_SECRET_ACCESS_KEY`
- `AWS_S3_ENDPOINT`
- `AWS_S3_FORCE_PATH_STYLE`

## Dependencies

- `@aws-sdk/client-s3`
- `@aws-sdk/s3-request-presigner`
- `ConfigService`

## Notes

- custom endpoints are supported for S3-compatible providers such as DigitalOcean Spaces
- `AWS_S3_FORCE_PATH_STYLE=true` is useful for some compatible endpoints and local emulators
- service throws clear NestJS HTTP/internal exceptions instead of leaking raw SDK errors

## Testing

Use targeted module tests instead of full-suite runs:

```bash
npm run test:module -- src/aws-s3
```

## Smoke Scenario

1. Set `FILE_STORAGE=s3` and valid AWS credentials in `.env`.
2. Upload a file through `POST /api/v1/files`.
3. Verify metadata exists in Postgres and binary exists in the configured bucket.
4. Call `GET /api/v1/files/:id` to confirm download works.
5. Delete the file through the service and confirm the object no longer exists.
