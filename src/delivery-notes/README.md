# Delivery Notes Module

A delivery note (otpremnica) groups transfers with the same source and destination.

- `GET /api/v1/delivery-notes` (search, location)
- `GET /api/v1/delivery-notes/:id`
- `POST /api/v1/delivery-notes`
- `PATCH /api/v1/delivery-notes/:id` changes the details and, with `removeTransferIds` and `addTransferIds`, the items

## Rules

- `400` when the transfers have different routes
- `409` when a transfer already has a delivery note
- a removed transfer stays as a transfer without a delivery note; the tools do not move
- at least one item must stay, and items cannot be removed when one of the locations is closed (`409`)
- the number never changes, so the date must stay in the same year
- numbers look like `142/2026`; the sequence starts at 1 every year (Europe/Belgrade)

Uses the transfer permissions.
