import "server-only";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const TOKEN_BYTES = 32; // 256-bit opaque secret

/**
 * Generate a fresh session token.
 *
 * Returns:
 *  - `raw`: the value placed (inside an HMAC envelope) in the cookie
 *  - `hash`: the sha256 of the raw token, stored in `admin_sessions.id`.
 *
 * Storing only the hash means a DB leak does not yield usable session tokens.
 */
export function generateSessionToken(): { raw: string; hash: string } {
  const raw = randomBytes(TOKEN_BYTES).toString("base64url");
  return { raw, hash: hashSessionToken(raw) };
}

export function hashSessionToken(raw: string): string {
  return createHash("sha256").update(raw).digest("base64url");
}

/**
 * Wrap the raw token in an HMAC envelope: `<raw>.<hmac>`. The HMAC lets the
 * server fast-reject tampered cookies without a DB lookup, providing DoS
 * resistance against attackers spraying random cookie values.
 */
export function signCookieValue(raw: string, secret: string): string {
  const sig = createHmac("sha256", secret).update(raw).digest("base64url");
  return `${raw}.${sig}`;
}

/**
 * Reverse the envelope. Returns the raw token if the HMAC is valid, else null.
 * Constant-time comparison protects against signature-leak timing attacks.
 */
export function verifyCookieValue(signed: string, secret: string): string | null {
  const dot = signed.lastIndexOf(".");
  if (dot < 0) return null;
  const raw = signed.slice(0, dot);
  const sig = signed.slice(dot + 1);
  const expected = createHmac("sha256", secret).update(raw).digest("base64url");
  const a = Buffer.from(sig, "base64url");
  const b = Buffer.from(expected, "base64url");
  if (a.length !== b.length) return null;
  return timingSafeEqual(a, b) ? raw : null;
}
