import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { and, eq, gt, isNull } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { adminSessions, adminUsers, tenants, type AdminUser, type Tenant } from "@/lib/db/schema";
import { env } from "@/lib/env";
import {
  generateSessionToken,
  hashSessionToken,
  signCookieValue,
  verifyCookieValue,
} from "@/lib/security/tokens";
import { readDemoSession } from "./demo-mode";

export type SessionContext = {
  user: AdminUser;
  tenant: Tenant;
  sessionId: string;
  expiresAt: Date;
};

export type SessionMeta = {
  ip?: string;
  userAgent?: string;
};

/**
 * Issue a new session for the given admin user. Inserts the hashed token into
 * `admin_sessions` and returns the (signed) cookie value to set on the response.
 * The raw token is never persisted — only its sha256.
 */
export async function createSession(
  userId: string,
  tenantId: string,
  meta: SessionMeta = {},
): Promise<{ cookieValue: string; expiresAt: Date }> {
  const { raw, hash } = generateSessionToken();
  const expiresAt = new Date(Date.now() + env.SESSION_TTL_HOURS * 60 * 60 * 1000);

  await db.insert(adminSessions).values({
    id: hash,
    userId,
    tenantId,
    expiresAt,
    ip: meta.ip,
    userAgent: meta.userAgent,
  });

  return { cookieValue: signCookieValue(raw, env.SESSION_COOKIE_SECRET), expiresAt };
}

/** Write the session cookie. Always HTTP-only, SameSite=Lax, Secure in prod. */
export async function setSessionCookie(cookieValue: string, expiresAt: Date): Promise<void> {
  const store = await cookies();
  store.set(env.SESSION_COOKIE_NAME, cookieValue, {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

/**
 * Resolve the current session.
 *
 * Memoised per request via React `cache()` so layout + page + nested RSCs all
 * share a single DB roundtrip. Returns null on any failure (no cookie, bad
 * HMAC, expired, user/tenant deactivated).
 */
export const getSession = cache(async (): Promise<SessionContext | null> => {
  const store = await cookies();
  const cookie = store.get(env.SESSION_COOKIE_NAME);
  if (!cookie) return null;

  // Demo-mode short-circuit: stateless cookie, no DB roundtrip. No-op in
  // production (readDemoSession returns null unless NODE_ENV !== production).
  const demo = readDemoSession(cookie.value);
  if (demo) return demo;

  const raw = verifyCookieValue(cookie.value, env.SESSION_COOKIE_SECRET);
  if (!raw) return null;

  const id = hashSessionToken(raw);
  const now = new Date();

  // Fail-soft: a DB outage must not 500 the page. Returning null here makes
  // the caller treat the user as logged-out, which is the safer default
  // (login page renders, protected pages redirect to login).
  let row;
  try {
    const rows = await db
      .select({ session: adminSessions, user: adminUsers, tenant: tenants })
      .from(adminSessions)
      .innerJoin(adminUsers, eq(adminUsers.id, adminSessions.userId))
      .innerJoin(tenants, eq(tenants.id, adminSessions.tenantId))
      .where(
        and(
          eq(adminSessions.id, id),
          gt(adminSessions.expiresAt, now),
          isNull(adminUsers.deletedAt),
          isNull(tenants.deletedAt),
          eq(tenants.isActive, true),
        ),
      )
      .limit(1);
    row = rows[0];
  } catch (err) {
    console.error("[getSession] database unavailable", err);
    return null;
  }
  if (!row) return null;

  return {
    user: row.user,
    tenant: row.tenant,
    sessionId: row.session.id,
    expiresAt: row.session.expiresAt,
  };
});

/** Revoke the current session in the DB and clear the cookie. */
export async function destroySession(): Promise<void> {
  const store = await cookies();
  const cookie = store.get(env.SESSION_COOKIE_NAME);
  if (cookie) {
    const raw = verifyCookieValue(cookie.value, env.SESSION_COOKIE_SECRET);
    // Demo cookies are stateless — nothing to revoke server-side. Real
    // sessions get the DB delete, but a DB outage must not block logout.
    if (raw && !raw.startsWith("demo:")) {
      try {
        await db.delete(adminSessions).where(eq(adminSessions.id, hashSessionToken(raw)));
      } catch (err) {
        console.error("[destroySession] database unavailable; clearing cookie anyway", err);
      }
    }
  }
  store.delete(env.SESSION_COOKIE_NAME);
}
