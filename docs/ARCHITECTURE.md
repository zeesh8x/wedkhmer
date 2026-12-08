# Architecture

```
shared/        plans.json, templates.json: one source for the database seed and the website fallback
frontend/      Next.js (App Router), TypeScript, Tailwind
  app/         routes only
  features/    invitation (template engine), templates, wizard, dashboard, auth, home
  components/  ui (shadcn-style primitives, hand-written) and site chrome
  i18n/        typed dictionaries; a missing Khmer key is a type error
  lib/         pure rules: RSVP limit, dates, CSV, images, tokens, designer schema
  services/    catalogue access (API, else shared files)
  mocks/       ALL demo data and browser persistence
backend/       FastAPI > repositories > SQLAlchemy models; Alembic migrations
```

## Template engine
A template is data: `layout`, `events`, `ornament`, `animation`, `colors`, fonts. `Cover` renders ten layouts in container-relative units, so thumbnails and full screens share code. `Invitation` builds the whole page from a `Wedding` object. The API stores `config` as JSONB without interpreting it, so a new design using existing layouts is a data change only. A new layout is a frontend change. A future visual editor would write the same structure.

## Design studio and music
`Wedding.design`, `colors`, `animation` and `music` are layered over a template (`withDesign`), so the template itself never changes. Rules live in `lib/studio.ts`: palettes, fonts, contrast, audio checks and `requiredPlan`. Music starts from the guest's tap, pauses when the page is hidden and has an on-screen switch. Uploaded songs sit in the browser draft until media storage exists.

## Language
The website language is a cookie (`wk_lang`) read on the server. Each wedding has its own language (`km`, `en`, `both`). Dates and numerals use our own formatter, so every browser shows the same Khmer text. Fonts are self-hosted: Moul, Noto Sans/Serif Khmer, Cormorant Garamond, Figtree.

## Private links
`/i/<wedding>/<random token>`. This replaces the name-based example (`/chan-family`) in the brief, because names in URLs are guessable and expose guest information. Personal pages send `noindex` and `no-referrer`; link previews never contain guest data.

## Replacing demo parts
`mocks/demo-store.ts` and `lib/draft.ts` are the seams: later phases swap them for API calls. `lib/designer.ts` defines the suggestion schema that a real AI provider must also satisfy (validated with Pydantic on the server).

## Security so far
Upload type, size and file-signature checks (client side); images re-encoded; Maps links restricted to Google over HTTPS; CSV formula protection; basic security headers. 

**Phase 3.** The browser talks only to the website; `app/api/v1/[...path]` forwards to FastAPI, so the session cookie is first-party and no CORS is opened. Passwords use Argon2; session, reset and preview tokens are random and stored only as SHA-256 hashes. Unsafe requests need a custom header (CSRF). Ownership is checked in one place (`services/weddings.owned`). Uploads are identified by content, images are re-encoded without metadata, and files are streamed only after a permission check (local disk or private S3 bucket). Drafts are written to IndexedDB first and synced in the background with a version number, so a second device cannot silently overwrite work.

## Payments
`services/khqr.py` reads the recipient's static KHQR and builds a one-time code for each order (amount, order code, expiry). `services/bakong.py` is the only caller of the Bakong Open API. A plan unlocks only when Bakong reports a successful transaction for that code's MD5 with the exact USD amount and receiving account (`services/payments.settle`), or when an administrator confirms it. The checkout page polls the order; `services/watcher.py` also checks in the background, so closing the page loses nothing. The token stays on the server.

## Publishing
Publishing stores a snapshot, so later edits are not visible to guests until republished. Plan limits live in `shared/plans.json` and are enforced by the API.
