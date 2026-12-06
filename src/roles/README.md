# Roles Module

## Purpose

Defines permission-bearing roles and lets authorized callers create, inspect, filter, update, and delete them.

## Responsibilities

- create roles with attached `PermissionEnum` values
- return roles with permission summaries
- replace role permissions on update
- validate role UUIDs on lookup/update/delete
- expose operator-based filtering for role fields and related permissions

## Main Models

- `Role`
- `Permission`

Prisma relation naming follows `PascalCase`, so repository/client code uses `Role.Permissions`.

## Endpoints

- `POST /api/v1/roles`
- `GET /api/v1/roles`
- `POST /api/v1/roles/filter`
- `GET /api/v1/roles/:id`
- `PATCH /api/v1/roles/:id`
- `DELETE /api/v1/roles/:id`

All `:id` route params use `ParseUUIDPipe`.

## DTOs And Validation

- `CreateRoleDto`
  - `name`: required string
  - `permissions`: non-empty array of `PermissionEnum`
- `UpdateRoleDto`
  - optional `name`
  - optional array of `PermissionEnum`

## Authorization

- guarded by `RolesGuard`
- module-level permissions: `PERM_ROLE_ALL` or `PERM_ALL`
- endpoint-specific permissions:
  - create: `PERM_ROLE_CREATE`
  - read/filter/list: `PERM_ROLE_READ`
  - update: `PERM_ROLE_UPDATE`
  - delete: `PERM_ROLE_DELETE`

`PermissionEnum` values are documented and stored in `UPPER_CASE`.

## Dependencies

- `PrismaModule`

## Notes

- role IDs are UUID strings
- updates replace the current permission set with the provided values
- the `SUPER_ADMIN` role is maintained by the seed flow, not by hardcoded bootstrap data
- repository filters are operator-based and can also target the related `Permissions` relation

## Testing

Use targeted module tests instead of full-suite runs:

```bash
npm run test:module -- src/roles
```

## Example

```http
PATCH /api/v1/roles/11111111-1111-1111-1111-111111111111
Content-Type: application/json

{
  "name": "support-admin",
  "permissions": ["PERM_USER_READ", "PERM_ROLE_READ"]
}
```

Filter payload example:

```json
{
  "general": {
    "name": { "operator": "LK", "value": "admin" }
  },
  "related": {
    "Permissions": {
      "permission": { "operator": "EQ", "value": "PERM_ROLE_READ" }
    }
  },
  "take": 20,
  "skip": 0
}
```
