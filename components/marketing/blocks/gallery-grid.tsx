"use client";
import * as React from "react";
import Image from "next/image";
import type { ImageSrc } from "@/lib/marketing/photos";

export type GalleryGridItem = {
  id: string;
  src: ImageSrc;
  alt: string;
  category: string;
};

type GalleryGridProps = {
  items: GalleryGridItem[];
  filters?: { key: string; label: string }[];
};

export function GalleryGrid({ items, filters }: GalleryGridProps) {
  const [active, setActive] = React.useState<string>(filters?.[0]?.key ?? "all");
  const filtered = React.useMemo(() => {
    if (!filters || active === "all") return items;
    return items.filter((i) => i.category === active);
  }, [items, filters, active]);

  return (
    <div>
      {filters && filters.length > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-2 mb-12">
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
      <div className="grid gap-4 md:gap-6 grid-cols-2 md:grid-cols-3">
        {filtered.map((item, i) => (
          <figure
            key={item.id}
            className={
              "gl-ring relative overflow-hidden rounded-2xl border border-white/8 bg-card aspect-square group " +
              (i % 5 === 0 ? "md:row-span-2 md:aspect-auto md:min-h-110" : "")
            }
          >
            <Image
              src={item.src}
              alt={item.alt}
              fill
              sizes="(min-width: 768px) 33vw, 50vw"
              className="object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-linear-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-4">
              <figcaption className="text-xs uppercase tracking-widest text-white/90">
                {item.alt}
              </figcaption>
            </div>
          </figure>
        ))}
      </div>
    </div>
  );
}
