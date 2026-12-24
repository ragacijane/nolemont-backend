# Transfers Module

Moves pieces of one article between two locations.

- `GET /api/v1/transfers` (search, article, location, dates, `hasDeliveryNote=false` for transfers still without a delivery note)
- `POST /api/v1/transfers`
  - serial tracked articles need `serialNumberIds`, the exact pieces to move
  - other articles need `quantity`

The stock, the pieces and the transfer are written in one transaction while the article row is locked. `409` means that the pieces are not at the source location or that the destination is closed. Transfers cannot be edited or deleted; a mistake is corrected with a transfer back.

Permissions: `PERM_TRANSFER_READ|CREATE`, `PERM_TRANSFER_ALL`, `PERM_ALL`.
