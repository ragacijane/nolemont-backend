# Locations Module

## Purpose

Manages warehouse locations: the central warehouse and the construction sites (gradilišta) that tools are moved between.

## Responsibilities

- create, list, read, update, and delete locations
- keep location `code` unique
- close a construction site once it has no tools and all its transfers have a delivery note, and reopen it
- refuse to delete a location that is still referenced by stock, serial numbers, transfers, or article prefills
- validate location UUIDs on lookup/update/delete

## Main Models

- `Location`

Related models that reference a location: `ArticleStock`, `ArticleSerialNumber`, `Transfer` (from/to), `ArticlePrefill` (default location).

## Endpoints

- `POST /api/v1/locations`
- `GET /api/v1/locations` (all locations ordered by name, no pagination)
- `GET /api/v1/locations/:id`
- `PATCH /api/v1/locations/:id`
- `POST /api/v1/locations/:id/close`
- `POST /api/v1/locations/:id/reopen`
- `DELETE /api/v1/locations/:id`

All `:id` route params use `ParseUUIDPipe`.

## DTOs And Validation

- `CreateLocationDto`
  - `code`: required string, trimmed
  - `name`: required string
  - `primaryContact`: optional string (defaults to `''`)
  - `address`: optional string (defaults to `''`)
  - `openedAt`: optional ISO date string or `null`
- `UpdateLocationDto`
  - `PartialType(CreateLocationDto)`; only provided fields are updated, `openedAt: null` clears the date
- `LocationResponseDto`
  - `id`, `code`, `name`, `primaryContact`, `address`, `openedAt` (`YYYY-MM-DD` or `null`), `closedAt` (timestamp or `null`), `createdAt`, `updatedAt`

## Errors

- `404` when the location does not exist
- `409` when the `code` already exists (Prisma `P2002`)
- `409` when deleting a location that is still referenced (pre-check, plus Prisma `P2003`)
- `409` when closing a site that still has tools or transfers without a delivery note
- `409` when closing or deleting the central warehouse

A closed site keeps its transfers and delivery notes, but cannot receive tools. Deleting is only for a location without any history.

## Authorization

- guarded by `RolesGuard`
- module-level permissions: `PERM_LOCATION_ALL` or `PERM_ALL`
- endpoint-specific permissions:
  - create: `PERM_LOCATION_CREATE`
  - read/list: `PERM_LOCATION_READ`
  - update, close, reopen: `PERM_LOCATION_UPDATE`
  - delete: `PERM_LOCATION_DELETE`

## Seed

`prisma/seed/seed_locations.ts` upserts the central warehouse (`CM`) and the construction sites by `code`, with fixed ids.

## Dependencies

- `PrismaModule`
