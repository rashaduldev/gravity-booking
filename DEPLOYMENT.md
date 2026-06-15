# Deploying Gravity Lines on Dokploy (Docker Compose)

This repo is a **single Next.js application** that powers three surfaces:

| Surface             | Route prefix      | Public subdomain                                  | Port   |
| ------------------- | ----------------- | ------------------------------------------------- | ------ |
| Public **website**  | `/[lang]/…`       | `previewgravitylines.tuwebeconomica.cloud`        | `3110` |
| Booking **panel**   | `/admin`, `/embed`, `/api` | `bookinggravitylines.tuwebeconomica.cloud`        | `3111` |

The same Docker image is deployed as **two services** (`website` + `booking`) on
two ports / two subdomains, backed by one shared Postgres database.

> The booking panel subdomain also serves the public site routes (same image),
> but Dokploy routes each subdomain to its own container/port as the client
> requested. Admins use `bookinggravitylines…/admin`; visitors use
> `previewgravitylines…`.

---

## 1. Prerequisites

- A Dokploy server with Traefik running (default Dokploy setup).
- No external database needed — this stack runs its **own built-in Postgres**
  (`postgres` service in `docker-compose.yml`), volume-backed and private.
- DNS A-records pointing both subdomains at the Dokploy server IP:
  - `previewgravitylines.tuwebeconomica.cloud`
  - `bookinggravitylines.tuwebeconomica.cloud`
- This repository pushed to `Ifyouthe/weco-booking-gravity` (branch `master`).

---

## 2. Create the Compose application in Dokploy

1. **Project → Create Service → Compose.**
2. **Provider:** GitHub → repo `Ifyouthe/weco-booking-gravity`, branch `master`.
3. **Compose path:** `docker-compose.yml` (repository root — already present).
4. Leave the build to Dokploy; the compose file builds the image once
   (`website`) and reuses it for `booking`.

---

## 3. Set environment variables

In the Compose service **Environment** tab, set these. **Do not set
`DATABASE_URL`** — it is derived inside `docker-compose.yml` from the
`POSTGRES_*` values (host = the internal `postgres` service), so app and DB can
never drift apart.

```env
# Built-in Postgres — just choose a strong password:
POSTGRES_USER=gravity
POSTGRES_PASSWORD=<strong-password>
POSTGRES_DB=gravity

WEBSITE_APP_URL=https://previewgravitylines.tuwebeconomica.cloud
BOOKING_APP_URL=https://bookinggravitylines.tuwebeconomica.cloud

SESSION_COOKIE_SECRET=<openssl rand -base64 48>   # must be ≥ 32 chars
MARKETING_TENANT_SLUG=gravity-lines

PAYPAL_CLIENT_ID=<...>
PAYPAL_CLIENT_SECRET=<...>
PAYPAL_ENV=sandbox            # switch to `live` for production payments

# SMTP is REQUIRED in production (the server refuses to boot without it).
# SMTP_PORT defaults to 587 if omitted; never set it to an empty value.
SMTP_HOST=<...>
SMTP_PORT=587
SMTP_USER=<...>
SMTP_PASS=<...>
SMTP_FROM=Gravity Lines <no-reply@gravitylines.com>
```

> **Why all the SMTP keys?** In production the app validates env on boot and
> refuses to start if `SMTP_HOST/USER/PASS/FROM` are missing (booking & contact
> emails depend on them). If you don't have SMTP yet, put valid-looking
> placeholders so the server boots — sending will simply fail until real
> credentials are added.

---

## 4. Domains

The two public subdomains are wired via **Traefik labels already in
`docker-compose.yml`**, so no manual domain entry is normally required:

- `website`  → `previewgravitylines.tuwebeconomica.cloud` (container port `3110`)
- `booking`  → `bookinggravitylines.tuwebeconomica.cloud` (container port `3111`)

TLS uses Traefik's `letsencrypt` cert resolver (Dokploy default). If your
Dokploy install names its resolver differently, update the
`…tls.certresolver=letsencrypt` labels.

> **Alternative (Dokploy UI):** if you prefer to manage domains in the UI,
> remove the `traefik.*` labels and add a Domain per service in Dokploy:
> service `website` → host `previewgravitylines…` → port `3110`; service
> `booking` → host `bookinggravitylines…` → port `3111`.

---

## 5. Deploy

Click **Deploy**. `docker compose up` starts only `website` (3110) and `booking`
(3111) and attaches them to Traefik. **Migrations are decoupled** — the `migrate`
service is behind a compose profile, so a migration problem can never crash or
block the deploy. The public site comes up either way; the booking/admin
features need the schema, so run migrations as the deliberate step below.

---

## 6. Run migrations (when the DB is reachable)

Migrate is a one-off you trigger explicitly. From the Dokploy host, in the
compose project directory:

```bash
docker compose --profile migrate run --rm --build migrate
```

It connects to the managed DB (`DATABASE_URL` from your Environment), retries
transient connection blips with backoff, applies `lib/db/migrations/*`, and
**fails loudly** on real problems — it never reports false success. The exact
reason is printed (missing `DATABASE_URL`, `password authentication failed`,
`database "..." does not exist`, or an unreachable host).

> The migrations create *tables*, not the database itself — make sure the
> database named in `DATABASE_URL` already exists on the managed server.

## 7. First-run seed (one time)

After migrating, create the first admin user + tenant (the slim runtime image
lacks the tooling, so use the same migrate image):

```bash
docker compose --profile migrate run --rm --build \
  -e SEED_TENANT_NAME="Gravity Lines" \
  -e SEED_TENANT_SLUG="gravity-lines" \
  -e SEED_ADMIN_EMAIL="admin@gravitylines.com" \
  -e SEED_ADMIN_PASSWORD="<strong-admin-password>" \
  migrate pnpm db:seed
```

`SEED_TENANT_SLUG` **must** equal `MARKETING_TENANT_SLUG` so the public site
renders that tenant's content. After seeding, log in at
`https://bookinggravitylines.tuwebeconomica.cloud/admin/login`.

---

## 8. Updating

Push to `master` and Dokploy redeploys `website` + `booking` automatically. If a
release adds new migrations, run the migrate step (section 6) again — it's
idempotent, so only new migrations apply. Admin-uploaded marketing assets
persist in the `gravity-uploads` volume; database data lives in the managed
Postgres.

---

## 9. Local development

Use the dev compose (Postgres only) and run the app on the host:

```bash
docker compose -f docker-compose.dev.yml up -d
pnpm install
pnpm db:migrate && pnpm db:seed
pnpm dev            # http://localhost:3110
```
