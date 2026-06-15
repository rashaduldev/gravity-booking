import "server-only";
import type { Dictionary } from "@/lib/i18n/dictionary";
import type { Locale } from "@/lib/i18n/config";
import type { MarketingService } from "./services";
import { listMarketingServices } from "./services";
import { bookingWidgetUrl } from "./booking-link";
import { PHOTOS, type ImageSrc } from "./photos";

/**
 * Hybrid tour shape: a marketing-friendly view of a tour that may come from
 * the CMS (resources table) or — when the DB is empty — from the per-locale
 * JSON dictionary. The component layer consumes only this DTO.
 */
export type ResolvedTour = {
  slug: string;
  name: string;
  summary: string;
  description: string;
  category: string;
  location: string;
  duration: string;
  difficulty: string;
  includes: string[];
  priceFrom: string | null; // null = "quote on request"
  currency: string;
  ctaUrl: string;
  image: ImageSrc;
  resourceId?: string;
};

/**
 * Stable ordering and per-expedition fallback price/image when the CMS has no
 * row. Gravity Lines is structured around the Expeditions model (not a single
 * flagship): Highline Traverse is fully developed; Northern Flowlines and
 * Central Icons are placeholders pending final copy per the master document.
 * Pricing is intentionally `null` (renders "Request a quote") until commercial
 * terms are confirmed.
 */
const TOUR_DEFAULTS: Array<{
  slug: string;
  priceFrom: string | null;
  image: ImageSrc;
}> = [
  { slug: "highline-traverse", priceFrom: null, image: PHOTOS.chimborazoDescent },
  { slug: "northern-flowlines", priceFrom: null, image: PHOTOS.andesToAmazon },
  { slug: "central-icons", priceFrom: null, image: PHOTOS.cotopaxiBlackSand },
  { slug: "custom-departures", priceFrom: null, image: PHOTOS.customPrivateTrip },
];

type TourCopy = {
  name: string;
  summary: string;
  description: string;
  category: string;
  location: string;
  duration: string;
  difficulty: string;
  includes: string[];
};

function readTourCopy(dict: Dictionary, slug: string): TourCopy | null {
  const items = dict.tours?.items as Record<string, TourCopy> | undefined;
  if (!items) return null;
  const item = items[slug];
  if (!item) return null;
  return item;
}

function slugFromName(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export type ResolveToursParams = {
  tenantId: string | null;
  tenantSlug: string;
  currency: string;
  lang: Locale;
  dictionary: Dictionary;
  limit?: number;
};

/**
 * Returns the public tour list for a locale. Strategy:
 *   1. Load CMS services for the tenant (may be empty).
 *   2. For every TOUR_DEFAULTS entry, pick localized copy from the dictionary.
 *   3. If a CMS service matches by slug (derived from name), overlay its price,
 *      currency, resourceId and CTA URL. Otherwise use the JSON defaults.
 * Result: a stable 8-tour list when the DB is empty; CMS-overlaid pricing
 * once resources are seeded.
 */
export async function resolveTours(
  params: ResolveToursParams,
): Promise<ResolvedTour[]> {
  const { tenantId, tenantSlug, currency, lang, dictionary, limit } = params;

  const cmsServices: MarketingService[] = tenantId
    ? await listMarketingServices(tenantId, tenantSlug, currency)
    : [];

  const cmsBySlug = new Map<string, MarketingService>();
  for (const svc of cmsServices) {
    cmsBySlug.set(slugFromName(svc.name), svc);
  }

  const out: ResolvedTour[] = [];
  for (const def of TOUR_DEFAULTS) {
    const copy = readTourCopy(dictionary, def.slug);
    if (!copy) continue;

    const cms = cmsBySlug.get(def.slug);
    const resourceId = cms?.id;
    const priceFrom = cms?.priceFrom ?? def.priceFrom;
    const cur = cms?.currency ?? currency;
    const ctaUrl = bookingWidgetUrl({ tenantSlug, resourceId, lang });

    out.push({
      slug: def.slug,
      name: copy.name,
      summary: copy.summary,
      description: copy.description,
      category: copy.category,
      location: copy.location,
      duration: copy.duration,
      difficulty: copy.difficulty,
      includes: copy.includes,
      priceFrom,
      currency: cur,
      ctaUrl,
      image: def.image,
      resourceId,
    });
  }

  return typeof limit === "number" ? out.slice(0, limit) : out;
}

export function findTour(tours: ResolvedTour[], slug: string): ResolvedTour | null {
  return tours.find((t) => t.slug === slug) ?? null;
}
