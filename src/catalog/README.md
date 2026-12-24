# Catalog Module

Lookup lists used by articles, plus the prefills of the article form.

## Endpoints

- `GET|POST /api/v1/catalog/:kind`, `PATCH|DELETE /api/v1/catalog/:kind/:id`
  - `kind`: `brands`, `categories`, `tool-groups`, `tool-types`, `impact-types`, `power-sources`
- `GET|POST /api/v1/article-prefills`, `PATCH|DELETE /api/v1/article-prefills/:id`

## Rules

- the `code` is unique and cannot be changed; the name is unique inside its list (tool types: inside their group)
- a tool type belongs to a tool group, and an article or prefill must use a type from its own group
- `409` when deleting an item that is still in use
- ids are plain strings: seeded items have readable ids (`brand-makita`), new ones get a UUID

Permissions: `PERM_CATALOG_READ|CREATE|UPDATE|DELETE`, `PERM_CATALOG_ALL`, `PERM_ALL`.
