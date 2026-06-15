import "server-only";
import { cache } from "react";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { tenants, type Tenant } from "@/lib/db/schema";

/**
 * Resolve a tenant by slug. Memoised per request via React `cache()` so multiple
 * RSCs in the same render do not duplicate the query.
 */
export const resolveTenantBySlug = cache(async (slug: string): Promise<Tenant | null> => {
  const rows = await db
    .select()
    .from(tenants)
    .where(and(eq(tenants.slug, slug), isNull(tenants.deletedAt), eq(tenants.isActive, true)))
    .limit(1);
  return rows[0] ?? null;
});

export const resolveTenantById = cache(async (id: string): Promise<Tenant | null> => {
  const rows = await db
    .select()
    .from(tenants)
    .where(and(eq(tenants.id, id), isNull(tenants.deletedAt), eq(tenants.isActive, true)))
    .limit(1);
  return rows[0] ?? null;
});
