# WedKhmer

Digital wedding invitations for Cambodia, in Khmer and English.

**Status:** ready for a first deployment and a real payment test. Accounts, saved weddings, plans, KHQR payment (automatic through Bakong, or confirmed by hand), publishing, guests and RSVP work with the API. Automatic detection has only been tested against a stand-in, never the real Bakong. To put it online, follow [docs/DEPLOY.md](docs/DEPLOY.md).

## Run it (quickest: website only)

Needs Node.js 20.9 or newer. These commands work in PowerShell, macOS and Linux.

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:3000. No database is needed: the catalogue is read from `shared/`. In this mode there are no accounts and the dashboard shows sample data. **To try accounts and saving, run it with the API (below).**

## Pages to try

| URL | What it is |
|---|---|
| `/` | Homepage (switch ខ្មែរ / EN at the top) |
| `/templates` | Gallery, 12 designs, filters, favourites |
| `/templates/royal-khmer` | Preview with your own names, mobile and desktop, opening animation |
| `/pricing` | Plans |
| `/create` | 7-step wizard ("Fill with sample couple" saves typing) |
| `/i/sokha-dara` | Public invitation |
| `/i/sokha-dara/7f3ka9d2m4qx8rvt` | Personal invitation for "Chan Family" (5 seats) |
| `/create/design` | Design studio: colours, fonts, styles, openings, background music |
| `/dashboard` | Couple dashboard |
| `/dashboard/guests` | Guests: add, edit, delete, copy link, share, export CSV |
| `/dashboard/blessings` | Reported gifts (always unverified) |
| `/checkout` | Pay by KHQR and publish (signed in) |
| `/admin` | Orders, payment code, bank connection, prices (administrators) |
| `/dashboard/ai-designer` | Design suggestions (rule-based, see below) |
| `/register`, `/login`, `/forgot-password` | Accounts (need the API) |
| `/dashboard` (signed in) | Your saved weddings: edit, delete, create a preview link |
| `/dashboard/settings` | Log out, delete account |
| `/p/<token>` | Private shared preview: 14 days, no payment code, replies off |

## Run with the API and PostgreSQL

### Docker

```bash
cp .env.example .env      # PowerShell: copy .env.example .env   then set POSTGRES_PASSWORD
docker compose up --build
```

Website http://localhost:3000, API docs http://localhost:8000/api/docs.
The compose file passes validation, but the images have **not** been built or run yet.

### Without Docker

Needs Python 3.11+ and PostgreSQL. If Docker is installed, this starts just the database (after creating `.env`):

```bash
docker compose run -d -p 127.0.0.1:5432:5432 db
```

Then:

```bash
cd backend
python -m venv .venv
source .venv/bin/activate            # PowerShell: .venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
export DATABASE_URL=postgresql+psycopg://USER:PASSWORD@localhost:5432/wedkhmer
                                     # PowerShell: $env:DATABASE_URL="postgresql+psycopg://..."
alembic upgrade head                 # run again after every update
python -m app.services.seed          # add --reset-prices to restore seed prices
uvicorn app.main:app --reload --port 8000
```

Then create `frontend/.env.local` containing `API_URL=http://localhost:8000` and restart the website.

**Forgot password:** no email service is connected. With `ENVIRONMENT=development` the reset link is printed in the API's terminal.

### Sharing with someone on another device

A `localhost` link only works on your own computer. For your partner in Cambodia to open a preview on their phone, the website, API, database and file storage must be hosted online with HTTPS (then set `SITE_URL`, `ENVIRONMENT=production`, `COOKIE_SECURE=true`).

## Tests

```bash
cd frontend && npm test && npm run typecheck && npm run build
cd backend && TEST_DATABASE_URL=postgresql+psycopg://.../wedkhmer_test python -m pytest   # wipes that database
# browser tests, with the website running:
pip install playwright pillow && python -m playwright install chromium
python e2e/smoke.py       # website started WITHOUT API_URL
python e2e/accounts.py    # website started WITH API_URL and the API running
python e2e/commerce.py    # same; set DATABASE_URL so it can create an admin
```

## What works and what does not

"With the API" means PostgreSQL and FastAPI are running. Without them the website shows sample data and has no accounts.

| Area | State |
|---|---|
| Language switching, templates, previews, design studio | Working |
| Accounts, saved weddings, photos, songs, preview links | Working with the API |
| Plans and limits, orders, publishing | Working with the API, enforced on the server |
| Automatic payment detection | Built; needs a Bakong token. Not yet tried against the real service |
| Manual payment confirmation (screenshot, then admin) | Working; the fallback |
| Guests, CSV import, personal links, RSVP seat limit, wishes, gift reports | Working with the API when signed in. Gift reports are never treated as verified payments |
| Admin page (orders, KHQR, prices) | Working |
| Password-reset e-mail | Not built; in development the link is printed in the server log |
| AI designer | Keyword rules and ready-written text, not a language model |
| Guest photo uploads, analytics for real weddings | Not built |
| S3 storage | Tested against a simulated S3 only |
| Docker images and server files | Configuration validates; never built or run on a server |
| Built-in music, sample photograph | Placeholders. Replace with licensed work |

## Before launch

Work through the checklist at the end of [docs/DEPLOY.md](docs/DEPLOY.md): real payment test, native Khmer review, legal and tax check, licensed music and photography, contact details.

See [docs/TODO.md](docs/TODO.md) for what remains.
