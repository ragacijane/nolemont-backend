# Transfers Module

Moves pieces of one article between two locations.

- `GET /api/v1/transfers` (search, article, location, dates, `hasDeliveryNote=false` for transfers still without a delivery note)
- `POST /api/v1/transfers`
  - serial tracked articles need `serialNumberIds`, the exact pieces to move
  - other articles need `quantity`
- `DELETE /api/v1/transfers/:id` discards a transfer and returns the pieces to the source

The stock, the pieces and the transfer are written in one transaction while the article row is locked. `409` means that the pieces are not at the source location or that the destination is closed. Transfers cannot be edited.

Discarding returns `409` when the transfer has a delivery note, when one of the locations is closed or when the pieces were moved again. The discarded transfer is deleted.

Permissions: `PERM_TRANSFER_READ|CREATE` (discarding uses `CREATE`), `PERM_TRANSFER_ALL`, `PERM_ALL`.
