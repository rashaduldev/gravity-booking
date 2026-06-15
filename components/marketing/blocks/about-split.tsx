import Link from "next/link";
import type { Route } from "next";
import { ParallaxImage } from "../motion/parallax-image";
import { Reveal } from "../motion/reveal";
import type { ImageSrc } from "@/lib/marketing/photos";

type AboutSplitProps = {
  image: ImageSrc;
  imageAlt: string;
  eyebrow?: string;
  title: string;
  paragraphs: string[];
  cta?: { label: string; href: string };
  reverse?: boolean;
};

export function AboutSplit({
  image,
  imageAlt,
  eyebrow,
  title,
  paragraphs,
  cta,
  reverse = false,
}: AboutSplitProps) {
  return (
    <div className={`grid items-center gap-12 lg:gap-20 lg:grid-cols-2`}>
      <div
        className={`gl-image-zoom relative aspect-4/5 overflow-hidden rounded-3xl ring-1 ring-white/5 ${reverse ? "lg:order-2" : "lg:order-1"}`}
      >
        <ParallaxImage src={image} alt={imageAlt} className="absolute inset-0" strength={30} sizes="(min-width: 1024px) 50vw, 100vw" />
      </div>
      <div className={reverse ? "lg:order-1" : "lg:order-2"}>
        <Reveal>
          {eyebrow && (
            <p className="text-xs uppercase tracking-[0.3em] text-primary mb-4">{eyebrow}</p>
          )}
          <h2 className="font-display text-4xl md:text-5xl text-text leading-tight">{title}</h2>
          <div className="mt-6 space-y-4 text-muted text-base md:text-lg leading-relaxed">
            {paragraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
          {cta && (
            <Link
              href={cta.href as Route}
              className="gl-arrow-host mt-8 inline-flex items-center gap-2 text-sm uppercase tracking-widest text-primary border-b border-primary/40 hover:border-primary pb-1"
            >
              {cta.label} <span className="gl-arrow">→</span>
            </Link>
          )}
        </Reveal>
      </div>
    </div>
  );
}
