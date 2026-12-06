# Auth Module

## Purpose

Authenticates users, issues JWT access and refresh tokens, refreshes sessions, exposes the current session, and clears persisted refresh tokens on logout.

## Responsibilities

- validate email/password sign-in
- create JWT access and refresh tokens
- hash and store refresh tokens
- set HTTP-only auth cookies at the controller layer
- refresh tokens from the refresh-token guard context
- return the current authenticated session
- clear stored refresh token on logout

## Main Models

- `User`
- related `Role` and `Permission` data loaded during sign-in

## Endpoints

- `POST /api/v1/auth/signin`
- `GET /api/v1/auth/refresh`
- `GET /api/v1/auth/me`
- `GET /api/v1/auth/logout`

## DTOs And Validation

- `AuthDto`
  - `email`: required email
  - `password`: required string

## Authorization

- `signin` is public via `@Public()`
- `refresh` uses `RefreshTokenGuard`
- `me` requires the global access-token guard
- `logout` requires the global access-token guard

## Dependencies

- `UsersModule`
- `JwtModule`
- `ConfigService`
- `argon2`

## Notes

- JWT `sub` carries the user UUID as a string
- refresh tokens are stored hashed, not in plain text
- access and refresh tokens are returned to the client through HTTP-only cookies
- `signin` and `refresh` return a safe `user` payload without raw JWTs in the response body
- auth responses use `Cache-Control: private, no-store`

## Testing

Use targeted module tests instead of full-suite runs:

```bash
npm run test:module -- src/auth
```

## Example

```http
POST /api/v1/auth/signin
Content-Type: application/json

{
  "email": "superadmin@test.com",
  "password": "Test1234!"
}
```
