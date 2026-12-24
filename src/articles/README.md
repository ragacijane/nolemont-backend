# Articles Module

An article is a tool **model**, not one physical tool. Two Makita DDF482 drills with different serial numbers are one article with two pieces.

| Same for the whole article (`articles`)                                      | Different for each piece (`article_serial_numbers`) |
| ---------------------------------------------------------------------------- | --------------------------------------------------- |
| code, name, brand, model, category, tool group/type, image, purchase details | serial number, location, status, note               |

## Rules

- brand + model is unique; more of the same tool is added with `POST /articles/:id/stock`
- new pieces always enter the central warehouse and leave it only by a transfer
- `serialTracked: true`: every piece has a serial number, and `article_stock` always equals the number of pieces at a location
- `serialTracked: false`: consumables and sets, only the quantity per location is tracked
- a piece is in use when it is outside the central warehouse; this is derived, not stored
- an article or piece that was transferred cannot be deleted

## Endpoints

- `GET /api/v1/articles` (search, filters, sorting, optional paging)
- `GET|PATCH|DELETE /api/v1/articles/:id`
- `POST /api/v1/articles`
- `POST /api/v1/articles/:id/stock`
- `PATCH|DELETE /api/v1/articles/:id/serial-numbers/:serialNumberId`
- `PUT /api/v1/articles/:id/image` (multipart `file`; JPG, PNG or WebP up to 5 MB)

Permissions: `PERM_ARTICLE_READ|CREATE|UPDATE|DELETE`, `PERM_ARTICLE_ALL`, `PERM_ALL`.
