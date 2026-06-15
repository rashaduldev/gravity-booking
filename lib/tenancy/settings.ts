import "server-only";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { tenantSettings } from "@/lib/db/schema";

/**
 * Bulk-fetch a set of `tenant_settings` keys for one tenant. Returns a Map of
 * key → raw jsonb value (may be primitives, objects, arrays). Callers narrow
 * each entry with their own typed helper — no implicit casting here.
 */
export async function getTenantSettings(
  tenantId: string,
  keys: string[],
): Promise<Map<string, unknown>> {
  if (keys.length === 0) return new Map();
  const rows = await db
    .select({ key: tenantSettings.key, value: tenantSettings.value })
    .from(tenantSettings)
    .where(and(eq(tenantSettings.tenantId, tenantId), inArray(tenantSettings.key, keys)));
  return new Map(rows.map((r) => [r.key, r.value as unknown]));
}

/**
 * Coerce an unknown jsonb cell to string. Returns `fallback` if missing/null.
 * Used by config resolvers to overlay tenant settings onto env defaults.
 */
export function settingString(
  settings: Map<string, unknown>,
  key: string,
  fallback: string,
): string {
  const v = settings.get(key);
  return typeof v === "string" && v.length > 0 ? v : fallback;
}

export function settingNumber(
  settings: Map<string, unknown>,
  key: string,
  fallback: number,
): number {
  const v = settings.get(key);
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim().length > 0) {
    const n = Number(v);
    if (Number.isFinite(n)) return n;
  }
  return fallback;
}

export function settingBool(
  settings: Map<string, unknown>,
  key: string,
  fallback: boolean,
): boolean {
  const v = settings.get(key);
  if (typeof v === "boolean") return v;
  if (typeof v === "string") {
    if (v === "true") return true;
    if (v === "false") return false;
  }
  return fallback;
}
