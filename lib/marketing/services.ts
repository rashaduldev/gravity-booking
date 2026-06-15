import "server-only";
import { and, asc, eq, isNull } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { resources } from "@/lib/db/schema";
import { bookingWidgetUrl } from "./booking-link";

/**
 * Stable DTO consumed by every marketing surface (RSC pages, the public
 * /api/public/services endpoint, and — later — the WordPress block whose
 * render_callback emits this exact shape from wp-json. Components depend on
 * this contract, never on the drizzle row type, so the UI is portable.
 */
export type MarketingService = {
  id: string;
  name: string;
  summary: string | null;
  description: string | null;
  priceFrom: string; // numeric(12,2) as canonical "123.45" string
  currency: string;
  durationMinutes: number | null;
  capacity: number;
  ctaUrl: string;
};

export type ListMarketingServicesOptions = {
  /** Limit the result set, e.g. for a homepage preview. */
  limit?: number;
};

/**
 * Returns the public-facing service catalogue for a tenant. Excludes inactive
 * and soft-deleted resources. Always returns an array — never throws on empty.
 */
export async function listMarketingServices(
  tenantId: string,
  tenantSlug: string,
  currency: string,
  opts: ListMarketingServicesOptions = {},
): Promise<MarketingService[]> {
  try {
    const query = db
      .select({
        id: resources.id,
        name: resources.name,
        description: resources.description,
        capacity: resources.capacity,
        basePrice: resources.basePrice,
        durationMinutes: resources.durationMinutes,
      })
      .from(resources)
      .where(
        and(
          eq(resources.tenantId, tenantId),
          eq(resources.isActive, true),
          isNull(resources.deletedAt),
        ),
      )
      .orderBy(asc(resources.name));

    const rows = opts.limit ? await query.limit(opts.limit) : await query;

    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      summary: r.description ? truncate(r.description, 140) : null,
      description: r.description,
      priceFrom: r.basePrice,
      currency,
      durationMinutes: r.durationMinutes,
      capacity: r.capacity,
      ctaUrl: bookingWidgetUrl({ tenantSlug, resourceId: r.id }),
    }));
  } catch (err) {
    console.warn(
      `[marketing] Failed to list services for tenant ${tenantId}; returning empty list. ` +
        (err instanceof Error ? err.message : String(err)),
    );
    return [];
  }
}

function truncate(s: string, max: number): string {
  if (s.length <= max) return s;
  return s.slice(0, max - 1).trimEnd() + "…";
}
