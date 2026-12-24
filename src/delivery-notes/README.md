# Delivery Notes Module

A delivery note (otpremnica) groups transfers with the same source and destination.

- `GET /api/v1/delivery-notes` (search, location)
- `GET /api/v1/delivery-notes/:id`
- `POST /api/v1/delivery-notes`

## Rules

- `400` when the transfers have different routes
- `409` when a transfer already has a delivery note
- numbers look like `142/2026`; the sequence starts at 1 every year (Europe/Belgrade)

Uses the transfer permissions.
