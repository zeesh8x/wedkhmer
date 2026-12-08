# API (v1)

Interactive docs: `/api/docs`.

| Method and path | Description |
|---|---|
| GET /api/v1/health | service and database state |
| GET /api/v1/plans | plans with prices |
| GET /api/v1/templates | filters: `category`, `style`, `plan`, `language`; `page`, `page_size` (max 100) |
| GET /api/v1/templates/{slug} | one active template |

| GET /api/v1/auth/session | `{ user }` or `{ user: null }` |
| POST /api/v1/auth/register, /login, /logout | session cookie `wk_session` (HttpOnly, SameSite=Lax) |
| GET, DELETE /api/v1/auth/me | current account; deletion needs the password and removes all files |
| POST /api/v1/auth/forgot-password, /reset-password | single-use link, 30 minutes |
| GET, POST /api/v1/weddings | own weddings (paginated); create |
| GET, PUT, DELETE /api/v1/weddings/{id} | whole document with events, photos, design, music; PUT needs `version`, 409 if stale |
| POST /api/v1/weddings/{id}/media | multipart `kind` = image, qr or audio; 8 MB |
| GET /api/v1/media/{id} | owner only; supports byte ranges |
| POST, DELETE /api/v1/weddings/{id}/preview-link | create (replaces older) or turn off |
| GET /api/v1/preview/{token}, /media/{id} | shared preview; never includes the payment code |

## Payments, publishing, guests

| Method and path | Description |
|---|---|
| GET /api/v1/payment-info, /payment-info/qr | recipient, whether detection is automatic; the static code |
| GET /api/v1/weddings/{id}/checkout | required plan, amounts owed, current order |
| POST /api/v1/weddings/{id}/orders | create or reuse an order; makes a one-time KHQR when automatic |
| POST /api/v1/orders/{id}/qr; GET …/qr.png | new one-time code; its image |
| GET /api/v1/orders/{id}/status | asks Bakong (throttled) and returns the order |
| POST /api/v1/orders/{id}/proof | screenshot for review by a person |
| POST, DELETE /api/v1/weddings/{id}/publish | publish a snapshot; take it down |
| /api/v1/weddings/{id}/guests, /guests/import, /replies, /wishes/{id}, /gifts/{id} | owner only |
| GET /api/v1/public/{slug}, …/guests/{token} | published invitation; a guest's own details |
| PUT …/guests/{token}/rsvp; POST …/wishes, …/gifts | replies; seat limit enforced; gifts stay unverified |
| /api/v1/admin/summary, /orders, /orders/{id}/(proof, approve, reject), /payment-settings, /bakong-test, /plans/{code} | administrators only |

Every POST, PUT, PATCH and DELETE needs the header `X-WK-CSRF: 1`. Another host's wedding or file answers 404.

Lists return `{ items, total, page, page_size }`. Errors return `{ error: { code, message, details } }`.

Planned: ai, analytics.
