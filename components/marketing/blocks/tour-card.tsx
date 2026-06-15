import Link from "next/link";
import type { Route } from "next";
import Image from "next/image";
import { cn } from "@/lib/utils";
import type { ImageSrc } from "@/lib/marketing/photos";

type TourCardProps = {
  href: string;
  image: ImageSrc;
  imageAlt: string;
  category: string;
  name: string;
  summary: string;
  priceLabel?: string;
  priceValue?: string;
  meta?: { label: string; value: string }[];
};

export function TourCard({
  href,
  image,
  imageAlt,
  category,
  name,
  summary,
  priceLabel,
  priceValue,
  meta,
}: TourCardProps) {
  return (
    <Link
      href={href as Route}
      className={cn(
        "gl-lift gl-ring gl-arrow-host group relative overflow-hidden rounded-2xl border border-white/8 bg-card flex flex-col",
      )}
    >
      <div className="relative aspect-4/3 overflow-hidden">
        <Image
          src={image}
          alt={imageAlt}
          fill
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          className="object-cover transition-transform duration-700 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-linear-to-t from-black/70 via-black/10 to-transparent pointer-events-none" />
        <span className="absolute top-4 left-4 text-[10px] uppercase tracking-widest bg-primary/90 text-white px-3 py-1 rounded-full">
          {category}
        </span>
      </div>
      <div className="p-6 flex-1 flex flex-col">
        <h3 className="font-display text-2xl text-text leading-tight">{name}</h3>
        <p className="mt-3 text-sm text-muted leading-relaxed line-clamp-3">{summary}</p>
        {meta && meta.length > 0 && (
          <dl className="mt-5 flex flex-wrap gap-3 text-xs text-muted">
            {meta.map((m) => (
              <div key={m.label} className="inline-flex items-center gap-1">
                <span className="uppercase tracking-widest text-text/60">{m.label}:</span>
                <span className="text-text/80">{m.value}</span>
              </div>
            ))}
          </dl>
        )}
        <div className="mt-auto pt-6 flex items-center justify-between">
          <div className="text-sm">
            {priceLabel && <span className="text-muted text-xs uppercase tracking-widest mr-1">{priceLabel}</span>}
            {priceValue && <span className="font-display text-xl text-primary">{priceValue}</span>}
          </div>
          <span className="text-xs uppercase tracking-widest text-text/70 group-hover:text-primary transition-colors gl-arrow">
            →
          </span>
        </div>
      </div>
    </Link>
  );
}
