// Note: this file is intentionally NOT marked "server-only". The functions are
// pure (argon2 hash/verify) and the underlying @node-rs/argon2 binding is a
// native addon that would fail to bundle into a client build anyway. Keeping
// it free of the server-only marker lets CLI scripts (e.g. scripts/seed.ts)
// re-use the same helpers without juggling --conditions=react-server.
import { hash, verify } from "@node-rs/argon2";

// OWASP 2024 recommended parameters for argon2id with reduced memory footprint
// (suitable for typical web hosting). Bump memoryCost if running on dedicated
// hardware. NEVER lower these without explicit security review.
//
// `algorithm` is omitted: @node-rs/argon2 defaults to argon2id, and importing
// its `Algorithm` const enum is incompatible with TS isolatedModules.
const ARGON_OPTS = {
  memoryCost: 19_456, // 19 MiB
  timeCost: 2,
  parallelism: 1,
  outputLen: 32,
} as const;

/** Hash a plaintext password. Returns the encoded argon2id string (~96 chars). */
export function hashPassword(password: string): Promise<string> {
  return hash(password, ARGON_OPTS);
}

/** Verify a plaintext password against a stored argon2id hash. */
export function verifyPassword(passwordHash: string, password: string): Promise<boolean> {
  return verify(passwordHash, password, ARGON_OPTS);
}

// ─────────────────────────────────────────────────────────────────────────
// Timing-equalisation hash — verified against when a login attempt does not
// match any user. Computed once per process so the first miss still pays the
// cost; from then on every miss takes ~the same time as a hit.
// ─────────────────────────────────────────────────────────────────────────
let dummyHash: Promise<string> | null = null;

export function dummyVerifyHash(): Promise<string> {
  if (!dummyHash) dummyHash = hashPassword("not-a-real-password");
  return dummyHash;
}
