/**
 * Single source of truth for "where does the Book Now button go?".
 */

import type { Locale } from "@/lib/i18n/config";

export type BookingLinkParams = {
  tenantSlug: string;
  resourceId?: string;
  lang?: Locale;
};

export function bookingWidgetUrl({
  tenantSlug,
  resourceId,
  lang,
}: BookingLinkParams): string {
  const qs = new URLSearchParams({ tenantSlug });
  if (resourceId) qs.set("resourceId", resourceId);
  if (lang) qs.set("lang", lang);
  return `/embed/booking-widget?${qs.toString()}`;
}
