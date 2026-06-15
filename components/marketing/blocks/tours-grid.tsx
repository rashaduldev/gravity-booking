"use client";
import * as React from "react";
import { TourCard } from "./tour-card";
import type { ImageSrc } from "@/lib/marketing/photos";

export type TourGridItem = {
  slug: string;
  href: string;
  image: ImageSrc;
  imageAlt: string;
  category: string;
  name: string;
  summary: string;
  priceLabel?: string;
  priceValue?: string;
  meta?: { label: string; value: string }[];
  /** Used for the filter chips; case-sensitive label that appears in the filter set. */
  filterKey: string;
};

type ToursGridProps = {
  items: TourGridItem[];
  filters?: { key: string; label: string }[];
};

export function ToursGrid({ items, filters }: ToursGridProps) {
  const [active, setActive] = React.useState<string>(filters?.[0]?.key ?? "all");
  const filtered = React.useMemo(() => {
    if (!filters || active === "all") return items;
    return items.filter((i) => i.filterKey === active);
  }, [items, filters, active]);

  return (
    <div>
      {filters && filters.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 mb-12 justify-center">
          {filters.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setActive(f.key)}
              className={
                "px-5 h-10 rounded-full text-xs uppercase tracking-widest border transition-colors " +
                (active === f.key
                  ? "bg-primary border-primary text-white"
                  : "border-white/15 bg-white/5 text-text/80 hover:border-primary hover:text-text")
              }
            >
              {f.label}
            </button>
          ))}
        </div>
      )}

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((t) => (
          <TourCard
            key={t.slug}
            href={t.href}
            image={t.image}
            imageAlt={t.imageAlt}
            category={t.category}
            name={t.name}
            summary={t.summary}
            priceLabel={t.priceLabel}
            priceValue={t.priceValue}
            meta={t.meta}
          />
        ))}
      </div>
    </div>
  );
}
