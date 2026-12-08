# Database

PostgreSQL. UUID primary keys, `created_at`, `updated_at` on every table.

## Implemented (migration 0001)
| Table | Notes |
|---|---|
| plans | unique `code`, `price_usd` (non-negative), localised content JSONB. Prices are edited here |
| templates | unique `slug`, bilingual name and description, indexed category/style/plan/active, `config` JSONB |
| template_assets | belongs to a template, cascade delete |

## Implemented (migration 0002)
| Table | Notes |
|---|---|
| users | unique email, Argon2 password hash, role `user` or `admin` |
| user_sessions, password_resets | only token hashes; expiry; removed with the user |
| weddings | owned by a user; `version` for safe concurrent saving; design settings in `appearance` JSONB |
| wedding_events | ordered events, indexed date |
| media | uploaded photos, payment codes and songs; the file itself is in local or S3 storage |
| wedding_photos | ordered, with role; points to media or to bundled sample artwork |
| invitations | preview revisions: token hash, expiry, revocation |
| co_hosts | table only; not used yet |
| audit_logs | action and identifiers, no personal data |

## Implemented (migrations 0003 and 0004)
| Table | Notes |
|---|---|
| orders | price copied onto the order; status pending, submitted, paid, rejected, cancelled |
| payment_transactions | unique (provider, reference), so one bank transaction cannot pay twice |
| payment_attempts | each one-time KHQR: unique md5, receiving account, expiry, last check |
| site_settings | payment recipient and code; renewed Bakong token |
| guests | unguessable token per household |
| rsvps, guest_messages, blessings | seat limit checked on the server; `verification_status` stays `unverified` |
| weddings (added) | plan, public address, published snapshot |
