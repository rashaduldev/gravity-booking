# syntax=docker/dockerfile:1

# ─────────────────────────────────────────────────────────────────────────────
# Gravity Lines — single image, served as two Dokploy services:
#   • website        → PORT 3110  (public marketing site, /[lang])
#   • booking panel  → PORT 3111  (admin /admin + embed /embed + /api)
# Both run the same Next.js standalone server; only PORT / APP_URL differ.
#
# Stages:
#   base     → Node + pnpm (corepack)
#   deps     → install ALL deps from the lockfile (cached layer)
#   builder  → next build → .next/standalone   (also reused as the migrator)
#   migrator → one-shot: drizzle-kit migrate (+ optional seed)
#   runner   → slim production image, runs `node server.js`
# ─────────────────────────────────────────────────────────────────────────────

FROM node:22-alpine AS base
ENV PNPM_HOME="/pnpm" \
    PATH="/pnpm:$PATH"
RUN corepack enable
WORKDIR /app

# ── deps ─────────────────────────────────────────────────────────────────────
FROM base AS deps
# libc6-compat keeps some native deps (argon2) happy on Alpine.
RUN apk add --no-cache libc6-compat
COPY package.json pnpm-lock.yaml ./
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --frozen-lockfile

# ── builder ──────────────────────────────────────────────────────────────────
FROM base AS builder
RUN apk add --no-cache libc6-compat
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Secrets are injected at runtime; skip strict env validation during build.
ENV NEXT_TELEMETRY_DISABLED=1 \
    SKIP_ENV_VALIDATION=1
RUN pnpm build

# ── migrator ───────────────────────────────────────────────────────────────
# Reuses the builder (has drizzle-kit + tsx + source). Run once on deploy.
# DATABASE_URL is read straight from the environment by drizzle.config.ts.
FROM builder AS migrator
ENV NODE_ENV=production
# Run tsx directly — no pnpm/corepack (and no network) at container start.
CMD ["node_modules/.bin/tsx", "scripts/migrate.ts"]

# ── runner ───────────────────────────────────────────────────────────────────
FROM base AS runner
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0
RUN addgroup --system --gid 1001 nodejs \
    && adduser --system --uid 1001 nextjs

# Standalone output: server + minimal node_modules, plus static assets & public.
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public

USER nextjs

# PORT is overridden per service (3110 website / 3111 booking) in compose.
EXPOSE 3110 3111
CMD ["node", "server.js"]