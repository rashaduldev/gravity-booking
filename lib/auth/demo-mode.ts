import "server-only";
import { env } from "@/lib/env";
import type { AdminUser, Tenant } from "@/lib/db/schema";
import { signCookieValue, verifyCookieValue } from "@/lib/security/tokens";
import type { SessionContext } from "./session";

/**
 * Dev-only "demo mode" — lets a developer sign in with the SEED_* credentials
 * and browse the admin shell without a running database. Activated implicitly
 * in non-production whenever the configured seed credentials are supplied at
 * the login form (matched in `lib/actions/admin/auth.ts`).
 *
 * Demo sessions are stateless: a signed JSON payload in the existing session
 * cookie, validated through the same HMAC envelope used for real sessions
 * (`signCookieValue` / `verifyCookieValue`). The DB is never consulted, so
 * Postgres can stay down.
 *
 * Hard guard: in production, all helpers behave as if demo mode does not
 * exist — `isDemoModeAllowed()` returns false and minted cookies are refused
 * on verify even if somehow set. Demo cookies cannot bypass real auth.
 */

const DEMO_PREFIX = "demo:";
const DEMO_USER_ID = "demo-user-0";
const DEMO_TENANT_ID = "demo-tenant-0";
const DEMO_SESSION_ID = "demo-session-0";
const DEMO_TTL_MS = 12 * 60 * 60 * 1000;

type DemoPayload = {
  v: 1;
  email: string;
  name: string;
  tenantSlug: string;
  tenantName: string;
  exp: number;
};

export function isDemoModeAllowed(): boolean {
  return env.NODE_ENV !== "production";
}

/**
 * Are the supplied credentials the configured SEED_* dev account?
 * Constant-ish comparison via `===` is fine here — the demo password is
 * non-secret by definition (printed in the UI).
 */
export function demoCredentialsMatch(
  tenantSlug: string,
  email: string,
  password: string,
): boolean {
  if (!isDemoModeAllowed()) return false;
  const expectedSlug = (process.env.SEED_TENANT_SLUG ?? "acme").toLowerCase();
  const expectedEmail = (process.env.SEED_ADMIN_EMAIL ?? "admin@example.com").toLowerCase();
  const expectedPassword = process.env.SEED_ADMIN_PASSWORD ?? "admin12345";
  return (
    tenantSlug.toLowerCase() === expectedSlug &&
    email.toLowerCase() === expectedEmail &&
    password === expectedPassword
  );
}

export function mintDemoCookie(): { cookieValue: string; expiresAt: Date } {
  const expiresAt = new Date(Date.now() + DEMO_TTL_MS);
  const payload: DemoPayload = {
    v: 1,
    email: (process.env.SEED_ADMIN_EMAIL ?? "admin@example.com").toLowerCase(),
    name: "Demo Admin",
    tenantSlug: (process.env.SEED_TENANT_SLUG ?? "acme").toLowerCase(),
    tenantName: process.env.SEED_TENANT_NAME ?? "Acme Bookings",
    exp: expiresAt.getTime(),
  };
  const raw = DEMO_PREFIX + Buffer.from(JSON.stringify(payload)).toString("base64url");
  return {
    cookieValue: signCookieValue(raw, env.SESSION_COOKIE_SECRET),
    expiresAt,
  };
}

/**
 * Verify and decode a demo cookie. Returns a synthetic SessionContext shaped
 * exactly like a real one, so any RSC that calls `getSession()` can render
 * without conditional logic. Returns null if the cookie is missing, not a
 * demo cookie, has a bad HMAC, is expired, or if demo mode has been disabled.
 */
export function readDemoSession(cookieValue: string | undefined): SessionContext | null {
  if (!cookieValue || !isDemoModeAllowed()) return null;
  const raw = verifyCookieValue(cookieValue, env.SESSION_COOKIE_SECRET);
  if (!raw || !raw.startsWith(DEMO_PREFIX)) return null;
  try {
    const json = Buffer.from(raw.slice(DEMO_PREFIX.length), "base64url").toString("utf8");
    const payload = JSON.parse(json) as Partial<DemoPayload>;
    if (
      payload.v !== 1 ||
      typeof payload.email !== "string" ||
      typeof payload.tenantSlug !== "string" ||
      typeof payload.exp !== "number"
    ) {
      return null;
    }
    if (payload.exp < Date.now()) return null;

    const now = new Date();
    const user: AdminUser = {
      id: DEMO_USER_ID,
      tenantId: DEMO_TENANT_ID,
      email: payload.email,
      passwordHash: "",
      name: payload.name ?? "Demo Admin",
      role: "owner",
      lastLoginAt: now,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };
    const tenant: Tenant = {
      id: DEMO_TENANT_ID,
      slug: payload.tenantSlug,
      name: payload.tenantName ?? "Demo Tenant",
      allowedOrigins: [],
      timezone: "UTC",
      currency: "USD",
      isActive: true,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };
    return {
      user,
      tenant,
      sessionId: DEMO_SESSION_ID,
      expiresAt: new Date(payload.exp),
    };
  } catch {
    return null;
  }
}

export function isDemoSession(session: SessionContext | null): boolean {
  return session?.sessionId === DEMO_SESSION_ID;
}
