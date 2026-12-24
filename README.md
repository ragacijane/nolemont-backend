# NestJS Starter Backend

## Architecture

This project is a modular NestJS backend built around:

- NestJS modules for `auth`, `users`, `roles`, `files`, and reusable `aws-s3`
- Prisma ORM with PostgreSQL
- global JWT access-token protection with permission-based authorization
- file metadata in Postgres and file binaries in local storage or S3-compatible storage
- UUID identifiers across API, DTOs, Prisma models, services, seeds, and tests

Current architecture decisions:

- Prisma relation fields follow `PascalCase` naming in the schema and generated client, for example `User.Role` and `Role.Permissions`
- permission enums follow `UPPER_CASE` naming
- filtering is operator-based rather than free-text-only search
- repositories own Prisma query construction details, while services stay focused on orchestration and business rules

Request flow in brief:

1. `main.ts` boots the app, Swagger, global validation, and the global access-token guard.
2. Controllers validate input and route UUID params through `ParseUUIDPipe`.
3. Services enforce business rules.
4. Repositories isolate Prisma access.
5. Prisma persists to PostgreSQL, while the files layer stores binaries locally or in S3.

## Modules

- [Auth](./src/auth/README.md)
- [Users](./src/users/README.md)
- [Roles](./src/roles/README.md)
- [Files](./src/files/README.md)
- [AWS S3](./src/aws-s3/README.md)

## Local Setup

1. Install dependencies:

```bash
npm install
```

2. Create your local env file:

```bash
cp .env.example .env
```

3. Start PostgreSQL only:

```bash
docker compose up -d db
```

Full stack:

```bash
docker compose up --build
```

4. Generate Prisma client:

```bash
npm run prisma:generate
```

5. Apply migrations:

```bash
npx prisma migrate dev
```

6. Seed baseline data and super admin:

```bash
npm run prisma:seed
```

7. Start the API locally:

```bash
npm run start:dev
```

Swagger is exposed at `http://localhost:3003/api/docs`.

## Environment Variables

For a detailed guide on adding new environment variables, see [ENV-README.md](./ENV-README.md).

Core:

```env
NODE_ENV=development
PORT=3003
APP_ENVIRONMENT=local
APP_VERSION=1.0.0
POSTGRES_HOST=localhost
POSTGRES_PORT=5436
POSTGRES_CONTAINER_PORT=5432
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres
POSTGRES_DB=revive
POSTGRES_SCHEMA=public
JWT_ACCESS_SECRET="some_secret_phrase_goes_here"
JWT_REFRESH_SECRET="some_secret_phrase_goes_here"
LOG_DESTINATION=console
BUGSNAG_API_KEY=
COOKIE_DOMAIN=
CORS_ALLOWED_ORIGINS=
STATIC_RESOURCES=
```

File storage:

```env
FILE_STORAGE=local
FILE_STORAGE_PATH=uploads
```

AWS S3:

```env
AWS_S3_REGION=eu-central-1
AWS_S3_BUCKET=nestjs-starter-dev
AWS_ACCESS_KEY_ID=example-access-key
AWS_SECRET_ACCESS_KEY=example-secret-key
AWS_S3_ENDPOINT=
AWS_S3_FORCE_PATH_STYLE=false
```

Super admin seed:

```env
SUPERADMIN_EMAIL=superadmin@test.com
SUPERADMIN_PASSWORD=Test1234!
SUPERADMIN_NAME=Super Admin
```

Docker:

```env
DOCKER_IMAGE=nestjs-starter:latest
```

## Prisma Migrations And Seed

- baseline migration: [prisma/migrations/20260626120000_uuid_ids_s3/migration.sql](./prisma/migrations/20260626120000_uuid_ids_s3/migration.sql)
- permission enum extension migration: [prisma/migrations/20260703120000_extend_permission_enum/migration.sql](./prisma/migrations/20260703120000_extend_permission_enum/migration.sql)
- existing integer-to-UUID migration strategy: [prisma/migrations/README.md](./prisma/migrations/README.md)

Useful commands:

```bash
npm run prisma:generate
npx prisma migrate dev
npx prisma migrate deploy
npm run prisma:seed
npm run prisma:seed:tmp
```

`prisma:seed:tmp` adds temporary test data (tools from the 2025 inventory list with
made-up transfers and delivery notes, codes `TMP-*`). It adds them only once. Before
real use remove the npm script, `prisma/seed/tmp_seed.ts` and
`prisma/seed/data/tmp-inventory.json`.

## Deployment

A push to `development` starts [.github/workflows/main.yaml](./.github/workflows/main.yaml), which
builds the image, runs the migrations, and starts the app on the droplet. It does not run the seeds.

Before the first deploy:

1. Add the repository secrets `DROPLET_HOST`, `DROPLET_USER`, `DROPLET_SSH_PRIVATE_KEY` and, if SSH
   does not use port 22, `DROPLET_PORT`. The droplet needs Docker with the Compose plugin.
2. Copy [.env.production.example](./.env.production.example) to `~/apps/nolemont-backend/.env` on the
   droplet and fill in the values.
3. Deploy the backend before the frontend.
4. After the first backend deploy, run the seed on the droplet. Without it there are no permissions,
   no central warehouse and no super admin account:

```bash
docker exec nolemont-backend-app npm run prisma:seed
# optional test data
docker exec nolemont-backend-app npm run prisma:seed:tmp
```

Running `prisma:seed` again sets the super admin password back to `SUPERADMIN_PASSWORD` from `.env`.

The API and the database are not published on the host. The frontend reaches the API through the
Docker network `nolemont-net`.

## AWS S3 Configuration

The reusable S3 module is documented in [src/aws-s3/README.md](./src/aws-s3/README.md).

Notes:

- leave `FILE_STORAGE=local` for local filesystem storage
- set `FILE_STORAGE=s3` to enable S3-backed file operations
- `AWS_S3_ENDPOINT` supports S3-compatible providers such as DigitalOcean Spaces
- set `AWS_S3_FORCE_PATH_STYLE=true` when your endpoint requires path-style URLs

## UUID Convention

- every primary key is a Prisma `String @id @default(uuid())`
- every foreign key that references those entities is also a `String`
- all REST route params use UUID strings and `ParseUUIDPipe`
- frontend and API consumers must stop sending numeric IDs for `users`, `roles`, and related references

## Filter Convention

- `filter` payloads use field-based operators instead of a single `search` string
- `general` is keyed by model fields, for example `name`, `email`, `createdAt`
- `related` is keyed by Prisma relation names, for example `Role` or `Permissions`
- `include` can forward Prisma relation includes when a listing endpoint needs nested data
- supported operators are `EQ`, `LK`, `LT`, `GT`, `LTE`, `GTE`, `BTIN`, `BTEX`

Example:

```json
{
  "general": {
    "name": { "operator": "LK", "value": "john" }
  },
  "related": {
    "Role": {
      "name": { "operator": "EQ", "value": "admin" }
    }
  },
  "include": {
    "Role": {
      "include": {
        "Permissions": true
      }
    }
  },
  "take": 20,
  "skip": 0
}
```

## Verification Commands

```bash
npm run lint
npm run test
npm run test:e2e
```
