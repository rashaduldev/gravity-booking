/**
 * Standalone migration runner for production / Docker.
 *
 * Applies the SQL files in lib/db/migrations using drizzle-orm's programmatic
 * migrator. Deliberately self-contained:
 *   - reads DATABASE_URL directly (does NOT import lib/env, so it only needs
 *     the DB URL — not the SMTP / PayPal / session secrets the app requires);
 *   - run with `tsx` directly (no pnpm/corepack at container start);
 *   - retries TRANSIENT connection failures with backoff (DB still warming up),
 *     but fails fast on permanent errors (bad credentials, missing database);
 *   - prints the exact failure reason and exits non-zero so the deploy stops.
 *
 * Tunables (env): MIGRATE_MAX_ATTEMPTS (default 10), MIGRATE_BASE_DELAY_MS (2000).
 *
 * Usage:
 *   tsx scripts/migrate.ts        (or: pnpm db:migrate)
 */

import { existsSync } from "node:fs";

// Load .env for local runs; in Docker the env comes from the container.
if (existsSync(".env")) process.loadEnvFile(".env");

import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

const MAX_ATTEMPTS = Math.max(1, Number(process.env.MIGRATE_MAX_ATTEMPTS ?? 10));
const BASE_DELAY_MS = Math.max(250, Number(process.env.MIGRATE_BASE_DELAY_MS ?? 2000));
const MIGRATIONS_FOLDER = "lib/db/migrations";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Postgres/drizzle wrap the underlying socket error, so the real cause (e.g.
// ECONNREFUSED) is nested under `.cause`. Flatten the whole chain before testing.
function errorChain(err: unknown): Array<{ code: string; message: string }> {
  const out: Array<{ code: string; message: string }> = [];
  let cur = err as { code?: unknown; message?: unknown; cause?: unknown } | undefined;
  for (let i = 0; cur && i < 10; i++) {
    out.push({
      code: (cur.code ?? "").toString().toUpperCase(),
      message: (cur.message ?? "").toString().toLowerCase(),
    });
    cur = cur.cause as typeof cur;
  }
  return out;
}

const TRANSIENT_CODES = new Set([
  "ECONNREFUSED", "ENOTFOUND", "ETIMEDOUT", "EAI_AGAIN", "ECONNRESET",
  "EPIPE", "EHOSTUNREACH", "ENETUNREACH",
  // postgres-js connection codes:
  "CONNECTION_REFUSED", "CONNECT_TIMEOUT", "CONNECTION_CLOSED",
  "CONNECTION_ENDED", "CONNECTION_DESTROYED",
  "57P03", // cannot_connect_now — the database system is starting up
]);

const TRANSIENT_PHRASES = [
  "econnrefused", "enotfound", "etimedout", "eai_again", "econnreset",
  "timeout", "connection refused", "could not connect", "connection closed",
  "connection ended", "connection terminated", "terminating connection",
  "the database system is starting up",
];

/**
 * Transient = worth retrying (DB not up yet / network blip). Permanent errors
 * — bad password, missing database, missing role — won't fix themselves, so we
 * surface them immediately instead of looping for a minute.
 */
function isTransient(err: unknown): boolean {
  for (const { code, message } of errorChain(err)) {
    if (code && TRANSIENT_CODES.has(code)) return true;
    if (TRANSIENT_PHRASES.some((p) => message.includes(p))) return true;
  }
  return false;
}

function describe(err: unknown): string {
  return err instanceof Error ? `${err.name}: ${err.message}` : String(err);
}

async function runOnce(url: string): Promise<void> {
  // Short connect timeout so a hung connect fails quickly and we can retry.
  const sql = postgres(url, { max: 1, connect_timeout: 10 });
  try {
    await migrate(drizzle(sql), { migrationsFolder: MIGRATIONS_FOLDER });
  } finally {
    await sql.end({ timeout: 5 });
  }
}

async function main() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    console.error(
      "[migrate] DATABASE_URL is not set. Set it in the Dokploy Environment tab, " +
        "e.g. postgres://user:password@managed-db-internal-host:5432/db",
    );
    process.exit(1);
  }

  // Redacted host log so failures are diagnosable without leaking the password.
  const safe = url.replace(/:\/\/([^:]+):[^@]*@/, "://$1:***@");
  console.log(`[migrate] target ${safe}`);

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      console.log(`[migrate] attempt ${attempt}/${MAX_ATTEMPTS}…`);
      await runOnce(url);
      console.log("[migrate] migrations applied successfully.");
      return;
    } catch (err) {
      const transient = isTransient(err);
      console.error(
        `[migrate] attempt ${attempt} failed (${transient ? "transient" : "permanent"}): ${describe(err)}`,
      );
      if (!transient || attempt === MAX_ATTEMPTS) {
        console.error(
          transient
            ? "[migrate] database still unreachable after all attempts — giving up."
            : "[migrate] permanent error — not retrying. Fix DATABASE_URL / credentials / database, then redeploy.",
        );
        process.exit(1);
      }
      const delay = Math.min(BASE_DELAY_MS * 2 ** (attempt - 1), 15_000);
      console.log(`[migrate] retrying in ${Math.round(delay / 1000)}s…`);
      await sleep(delay);
    }
  }
}

main().catch((err) => {
  console.error("[migrate] unexpected error:", describe(err));
  process.exit(1);
});
