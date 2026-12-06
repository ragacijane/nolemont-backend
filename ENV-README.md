# Environment Variables Guide

This file is a short checklist for every time a new environment variable is added to the project.

## Required Places

When you add a new environment variable, check the following places:

1. Add it to [.env.example](/Users/zentrix/Projects/nestjs-starter/.env.example:1).
2. Add it to local [.env](/Users/zentrix/Projects/nestjs-starter/.env:1) if it is needed for development.
3. If the env is part of the application runtime, add the key to [src/enum/EnvironmentVariableKey.ts](/Users/zentrix/Projects/nestjs-starter/src/enum/EnvironmentVariableKey.ts:1).
4. If the env is required or has format or allowed-value rules, add validation in [src/config/env.validation.ts](/Users/zentrix/Projects/nestjs-starter/src/config/env.validation.ts:1).
5. If the env affects Docker runtime, add it to [docker-compose.yaml](/Users/zentrix/Projects/nestjs-starter/docker-compose.yaml:1) and/or [docker-compose.prod.yml](/Users/zentrix/Projects/nestjs-starter/docker-compose.prod.yml:1).
6. If the env affects image build or container startup, check [Dockerfile](/Users/zentrix/Projects/nestjs-starter/Dockerfile:1) and [Dockerfile.dev](/Users/zentrix/Projects/nestjs-starter/Dockerfile.dev:1).
7. If the env affects Prisma runtime, seed, or migration flow, check [src/prisma/database-url.ts](/Users/zentrix/Projects/nestjs-starter/src/prisma/database-url.ts:1), [src/prisma/prisma.service.ts](/Users/zentrix/Projects/nestjs-starter/src/prisma/prisma.service.ts:1), [prisma.config.ts](/Users/zentrix/Projects/nestjs-starter/prisma.config.ts:1), and `prisma/seed/*`.
8. Add documentation to [README.md](/Users/zentrix/Projects/nestjs-starter/README.md:1) if other team members need to know about the env.
9. If the env introduces new behavior branches, add or update tests.

## When Only `.env` And `.env.example` Are Enough

Only `.env` and `.env.example` are enough when the variable is:

- auxiliary and used only outside application runtime
- not required for boot
- not affecting Docker, Prisma, or startup configuration

In all other cases, go through the full checklist above.

## Common Patterns

For ordinary runtime config:

1. `.env.example`
2. `.env`
3. `EnvironmentVariableKey`
4. `env.validation.ts`
5. the place where it is read through `ConfigService`
6. `README.md`

For Docker-related env:

1. `.env.example`
2. `.env`
3. `docker-compose.yaml`
4. `docker-compose.prod.yml`
5. `README.md` when needed

For database or env changes that affect Prisma:

1. `.env.example`
2. `.env`
3. `EnvironmentVariableKey`
4. `env.validation.ts`
5. `src/prisma/database-url.ts`
6. `src/prisma/prisma.service.ts`
7. `prisma.config.ts`
8. `prisma/seed/*`
9. `README.md`

## Notes

- Do not leave inline comments in the form `KEY= # comment`, because that can be parsed as an actual string value.
- If a value is optional, use an empty string without a trailing comment: `KEY=`.
- If an env must exist in production deployment, also check CI/CD or the external deployment secret store outside this repository.
