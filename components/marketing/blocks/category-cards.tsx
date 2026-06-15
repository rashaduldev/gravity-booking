import Link from "next/link";
import Image from "next/image";
import type { Route } from "next";
import type { ImageSrc } from "@/lib/marketing/photos";
import { Reveal } from "../motion/reveal";

export type CategoryCardItem = {
  title: string;
  body: string;
  image: ImageSrc;
  href?: string;
};

type CategoryCardsProps = {
  items: CategoryCardItem[];
  eyebrow?: string;
  title?: string;
  subtitle?: string;
};

export function CategoryCards({ items, eyebrow, title, subtitle }: CategoryCardsProps) {
  return (
    <div>
      {(eyebrow || title || subtitle) && (
        <div className="text-center mb-16 max-w-2xl mx-auto">
          {eyebrow && (
            <p className="text-xs uppercase tracking-[0.3em] text-primary mb-4">{eyebrow}</p>
          )}
          {title && <h2 className="font-display text-4xl md:text-5xl text-text">{title}</h2>}
          {subtitle && <p className="mt-4 text-muted text-lg">{subtitle}</p>}
        </div>
      )}
      <div className="grid gap-6 md:grid-cols-3">
        {items.map((item, i) => {
          const inner = (
            <article className="group relative overflow-hidden rounded-2xl border border-white/8 bg-card h-full min-h-[28rem] flex flex-col justify-end">
              <Image
                src={item.image}
                alt={item.title}
                fill
                sizes="(min-width: 768px) 33vw, 100vw"
                className="object-cover opacity-65 group-hover:opacity-80 group-hover:scale-105 transition-all duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-black/10 pointer-events-none" />
              <div className="relative p-8">
                <span className="font-display text-5xl text-primary/70 leading-none">
                  0{i + 1}
                </span>
                <h3 className="font-display text-2xl mt-4 text-white">{item.title}</h3>
                <p className="mt-3 text-sm text-white/75 leading-relaxed">{item.body}</p>
              </div>
            </article>
          );
          return (
            <Reveal key={item.title} delay={i * 80}>
              {item.href ? (
                <Link href={item.href as Route} className="block h-full">
                  {inner}
                </Link>
              ) : (
                inner
              )}
            </Reveal>
          );
        })}
      </div>
    </div>
  );
}
