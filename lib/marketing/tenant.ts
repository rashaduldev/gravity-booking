import "server-only";
import { cache } from "react";
import { resolveTenantBySlug } from "@/lib/tenancy/resolve";
import type { Tenant } from "@/lib/db/schema";

/**
 * Resolve the active tenant for the marketing site. Single-tenant per deploy:
 * the slug is read from MARKETING_TENANT_SLUG (falls back to SEED_TENANT_SLUG,
 * then the literal "acme" so a freshly-cloned repo boots).
 *
 * Returns null when the DB is unreachable or the tenant isn't seeded yet —
 * marketing pages render a graceful empty state instead of crashing.
 */
export const getMarketingTenant = cache(async (): Promise<Tenant | null> => {
  const slug =
    process.env.MARKETING_TENANT_SLUG?.trim() ||
    process.env.SEED_TENANT_SLUG?.trim() ||
    "acme";

  try {
    return await resolveTenantBySlug(slug);
  } catch (err) {
    console.warn(
      `[marketing] Tenant resolution failed for "${slug}"; rendering empty state. ` +
        (err instanceof Error ? err.message : String(err)),
    );
    return null;
  }
});

export function getMarketingTenantSlug(): string {
  return (
    process.env.MARKETING_TENANT_SLUG?.trim() ||
    process.env.SEED_TENANT_SLUG?.trim() ||
    "acme"
  );
}
