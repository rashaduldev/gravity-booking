import type { Tenant } from "@/lib/db/schema";

/**
 * Check whether the request `Origin` is allowed for this tenant. Called from
 * embed-facing API routes AFTER the tenant has been resolved. Origins are
 * compared case-insensitively; the `*` wildcard disables the check.
 */
export function isOriginAllowed(tenant: Pick<Tenant, "allowedOrigins">, origin: string | null): boolean {
  if (!origin) return false;
  if (tenant.allowedOrigins.includes("*")) return true;
  const normalised = origin.toLowerCase();
  return tenant.allowedOrigins.some((o) => o.toLowerCase() === normalised);
}

/**
 * Build the per-tenant CORS headers. Pass these to NextResponse for embed/public
 * API responses so the browser accepts the cross-origin call.
 */
export function tenantCorsHeaders(origin: string): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": origin,
    Vary: "Origin",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-Tenant-Slug",
  };
}
