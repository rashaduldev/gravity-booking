import Link from "next/link";
import Image from "next/image";
import type { Route } from "next";
import { Reveal } from "../motion/reveal";

export type GalleryStripItem = {
  src: string;
  alt: string;
};

type GalleryStripProps = {
  items: GalleryStripItem[];
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  cta?: { label: string; href: string };
};

export function GalleryStrip({
  items,
  eyebrow,
  title,
  subtitle,
  cta,
}: GalleryStripProps) {
  return (
    <div>
      {(eyebrow || title || subtitle) && (
        <div className="text-center mb-12 max-w-2xl mx-auto">
          {eyebrow && (
            <p className="text-xs uppercase tracking-[0.3em] text-primary mb-4">{eyebrow}</p>
          )}
          {title && <h2 className="font-display text-4xl md:text-5xl text-text">{title}</h2>}
          {subtitle && <p className="mt-4 text-muted">{subtitle}</p>}
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4 auto-rows-[12rem] md:auto-rows-[16rem]">
        {items.map((item, i) => {
          const span =
            i === 0
              ? "md:col-span-2 md:row-span-2"
              : i === 3
                ? "md:row-span-2"
                : "";
          return (
            <Reveal key={i} delay={i * 60} className={span}>
              <div className="relative w-full h-full overflow-hidden rounded-xl group">
                <Image
                  src={item.src}
                  alt={item.alt}
                  fill
                  sizes="(min-width: 768px) 33vw, 50vw"
                  className="object-cover group-hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 ring-1 ring-inset ring-white/5 pointer-events-none" />
              </div>
            </Reveal>
          );
        })}
      </div>

      {cta && (
        <div className="mt-12 text-center">
          <Link
            href={cta.href as Route}
            className="inline-flex items-center gap-2 text-sm uppercase tracking-widest text-primary border-b border-primary/40 hover:border-primary pb-1"
          >
            {cta.label} →
          </Link>
        </div>
      )}
    </div>
  );
}
