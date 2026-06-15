/**
 * Seed script — provisions a tenant + owner admin so /admin/login is usable.
 *
 * Idempotent: existing rows are detected and reused; the script never throws
 * on a duplicate insert. Safe to re-run.
 *
 * Configure via environment variables (.env is loaded automatically):
 *   SEED_TENANT_SLUG     default: "acme"
 *   SEED_TENANT_NAME     default: "Acme Bookings"
 *   SEED_ADMIN_EMAIL     default: "admin@example.com"
 *   SEED_ADMIN_PASSWORD  default: a randomly generated 16-char password
 *                                  (printed once at the end of the run)
 *
 * Usage:
 *   npm run db:seed
 *   SEED_ADMIN_EMAIL=me@example.com SEED_ADMIN_PASSWORD='hunter2hunter2' npm run db:seed
 */

import { existsSync } from "node:fs";
import { randomBytes } from "node:crypto";

// Load .env BEFORE any module that reads process.env.
// process.loadEnvFile is Node 21+ native — no dotenv dependency required.
if (existsSync(".env")) process.loadEnvFile(".env");

import { drizzle } from "drizzle-orm/postgres-js";
import { and, eq } from "drizzle-orm";
import postgres from "postgres";
import { adminUsers, tenants, type AdminUser, type Tenant } from "../lib/db/schema";
import { hashPassword } from "../lib/security/auth";

// ────────────────────────────────────────────────────────────
// CLI presentation
// ────────────────────────────────────────────────────────────
const useColor = process.stdout.isTTY && !process.env.NO_COLOR;
const c = (code: string) => (useColor ? code : "");
const ANSI = {
  reset: c("\x1b[0m"),
  dim: c("\x1b[2m"),
  bold: c("\x1b[1m"),
  red: c("\x1b[31m"),
  green: c("\x1b[32m"),
  yellow: c("\x1b[33m"),
  cyan: c("\x1b[36m"),
};

const log = {
  info: (msg: string) => console.log(`${ANSI.cyan}[seed]${ANSI.reset} ${msg}`),
  ok: (msg: string) => console.log(`${ANSI.green}✓${ANSI.reset} ${msg}`),
  warn: (msg: string) => console.log(`${ANSI.yellow}⚠${ANSI.reset} ${msg}`),
  err: (msg: string) => console.error(`${ANSI.red}✗${ANSI.reset} ${msg}`),
  hr: () => console.log(`${ANSI.dim}${"─".repeat(60)}${ANSI.reset}`),
};

function maskDsn(url: string): string {
  return url.replace(/(:\/\/[^:]+:)([^@]+)(@)/, "$1***$3");
}

function generatePassword(length = 16): string {
  // base64url ≈ 4/3 expansion, so request ~3/4 length in bytes.
  return randomBytes(Math.ceil(length * 0.75))
    .toString("base64url")
    .slice(0, length);
}

// ────────────────────────────────────────────────────────────
// Config (env-driven with safe defaults)
// ────────────────────────────────────────────────────────────
const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  log.err("DATABASE_URL is not set.");
  console.error("  Create .env from .env.example, or pass DATABASE_URL inline.");
  process.exit(1);
}

const slug = (process.env.SEED_TENANT_SLUG ?? "acme").toLowerCase();
const tenantName = process.env.SEED_TENANT_NAME ?? "Acme Bookings";
const email = (process.env.SEED_ADMIN_EMAIL ?? "admin@example.com").toLowerCase();
const providedPassword = process.env.SEED_ADMIN_PASSWORD;

if (providedPassword !== undefined && providedPassword.length < 8) {
  log.err("SEED_ADMIN_PASSWORD must be at least 8 characters.");
  process.exit(1);
}
if (!/^[a-z0-9-]+$/.test(slug)) {
  log.err(`Invalid SEED_TENANT_SLUG "${slug}" — use lowercase letters, digits, dashes.`);
  process.exit(1);
}
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  log.err(`Invalid SEED_ADMIN_EMAIL "${email}".`);
  process.exit(1);
}

const password = providedPassword ?? generatePassword();
const passwordWasGenerated = providedPassword === undefined;

// ────────────────────────────────────────────────────────────
// Main
// ────────────────────────────────────────────────────────────
async function ensureTenant(db: ReturnType<typeof drizzle>): Promise<{ tenant: Tenant; created: boolean }> {
  const existing = await db
    .select()
    .from(tenants)
    .where(eq(tenants.slug, slug))
    .limit(1);

  if (existing[0]) return { tenant: existing[0], created: false };

  const inserted = await db
    .insert(tenants)
    .values({ slug, name: tenantName })
    .returning();
  return { tenant: inserted[0]!, created: true };
}

async function ensureAdmin(
  db: ReturnType<typeof drizzle>,
  tenantId: string,
): Promise<{ admin: AdminUser; created: boolean }> {
  const existing = await db
    .select()
    .from(adminUsers)
    .where(and(eq(adminUsers.tenantId, tenantId), eq(adminUsers.email, email)))
    .limit(1);

  if (existing[0]) return { admin: existing[0], created: false };

  const passwordHash = await hashPassword(password);
  const nameFromEmail = email.split("@")[0] ?? email;
  const inserted = await db
    .insert(adminUsers)
    .values({
      tenantId,
      email,
      passwordHash,
      name: nameFromEmail,
      role: "owner",
    })
    .returning();
  return { admin: inserted[0]!, created: true };
}

async function main() {
  log.info(`Database: ${maskDsn(DATABASE_URL!)}`);
  log.info(`Target tenant: ${ANSI.bold}${slug}${ANSI.reset} (${tenantName})`);
  log.info(`Target admin:  ${ANSI.bold}${email}${ANSI.reset}`);
  log.hr();

  // Dedicated short-lived connection — independent of the app's pooled client.
  const client = postgres(DATABASE_URL!, { prepare: false, max: 1 });
  const db = drizzle(client);

  try {
    const tenantResult = await ensureTenant(db);
    if (tenantResult.created) {
      log.ok(`Tenant created       (id: ${tenantResult.tenant.id})`);
    } else {
      log.warn(`Tenant already exists (id: ${tenantResult.tenant.id}) — reusing`);
    }

    const adminResult = await ensureAdmin(db, tenantResult.tenant.id);
    if (adminResult.created) {
      log.ok(`Admin created        (id: ${adminResult.admin.id}, role: owner)`);
      log.hr();
      console.log(`${ANSI.bold}Sign-in credentials${ANSI.reset}`);
      console.log(`  Workspace : ${ANSI.bold}${slug}${ANSI.reset}`);
      console.log(`  Email     : ${ANSI.bold}${email}${ANSI.reset}`);
      console.log(
        `  Password  : ${ANSI.bold}${password}${ANSI.reset}` +
          (passwordWasGenerated ? `${ANSI.dim}  (auto-generated — store it now)${ANSI.reset}` : ""),
      );
      log.hr();
      log.info(`Sign in at: ${process.env.APP_URL ?? "http://localhost:3000"}/admin/login`);
    } else {
      log.warn(`Admin already exists  (id: ${adminResult.admin.id}) — password unchanged`);
      log.info("To reset the password, delete the row and re-run:");
      console.log(
        `${ANSI.dim}    DELETE FROM admin_users WHERE id = '${adminResult.admin.id}';${ANSI.reset}`,
      );
    }
  } finally {
    await client.end({ timeout: 5 });
  }
}

main().catch((err: unknown) => {
  const message = err instanceof Error ? err.message : String(err);
  log.err(`Seed failed: ${message}`);
  if (err instanceof Error && err.stack) {
    console.error(`${ANSI.dim}${err.stack}${ANSI.reset}`);
  }
  process.exit(1);
});
