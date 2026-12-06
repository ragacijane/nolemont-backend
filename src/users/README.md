# Users Module

## Purpose

Manages application users and exposes CRUD-style endpoints for authenticated callers with user permissions.

## Responsibilities

- create users with hashed passwords
- validate referenced role UUIDs before creation
- fetch single users and filtered user lists
- update or delete users by UUID
- expose operator-based filtering for user fields and related role fields

## Main Models

- `User`
- related `Role`

Prisma relation naming follows `PascalCase`, so repository/client code uses `User.Role` and `Role.Permissions`.

## Endpoints

- `POST /api/v1/users`
- `POST /api/v1/users/filter`
- `GET /api/v1/users/:id`
- `PATCH /api/v1/users/:id`
- `DELETE /api/v1/users/:id`

All `:id` route params use `ParseUUIDPipe`.

## DTOs And Validation

- `CreateUserDto`
  - `name`: required string
  - `email`: required email
  - `password`: required string
  - `roleId`: required UUID
- `UpdateUserDto`
  - partial version of `CreateUserDto`

## Authorization

- guarded by `RolesGuard`
- module-level permissions: `PERM_USER_ALL` or `PERM_ALL`
- endpoint-specific permissions:
  - create: `PERM_USER_CREATE`
  - read/filter: `PERM_USER_READ`
  - update: `PERM_USER_UPDATE`
  - delete: `PERM_USER_DELETE`

## Dependencies

- `RolesModule`
- `PrismaModule`
- `argon2` for password hashing

## Notes

- user IDs are UUID strings end-to-end
- role existence is checked before user creation
- `refreshToken` is persisted on the user record
- list filters can target both user fields and the related `Role` relation

## Testing

Use targeted module tests instead of full-suite runs:

```bash
npm run test:module -- src/users
```

## Example

Request:

```http
POST /api/v1/users
Content-Type: application/json

{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "Test1234!",
  "roleId": "22222222-2222-2222-2222-222222222222"
}
```

Response shape:

```json
{
  "id": "11111111-1111-1111-1111-111111111111",
  "name": "Jane Doe",
  "email": "jane@example.com",
  "roleId": "22222222-2222-2222-2222-222222222222"
}
```

Filter payload example:

```json
{
  "general": {
    "name": { "operator": "LK", "value": "Jane" },
    "email": { "operator": "EQ", "value": "jane@example.com" }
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
  }
}
```
