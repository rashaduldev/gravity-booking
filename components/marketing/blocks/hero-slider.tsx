"use client";
import * as React from "react";
import Image from "next/image";
import { Container } from "../shell/container";
import { BookingCta } from "../shell/booking-cta";
import { cn } from "@/lib/utils";
import type { ImageSrc } from "@/lib/marketing/photos";

type HeroSliderProps = {
  images: ImageSrc[];
  imageAlt: string;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  primaryCta?: { label: string; href: string };
  secondaryCta?: { label: string; href: string };
  /** Time each slide is shown, in ms. */
  intervalMs?: number;
};

const SLIDE_MS = 1100;

/**
 * Full-bleed hero slideshow that loops INFINITELY in one direction. We append a
 * clone of the first image; when the track reaches the clone it snaps back to 0
 * with the transition disabled (invisible because the clone === first image),
 * then keeps sliding left forever. Headline/CTAs stay static over the imagery.
 */
export function HeroSlider({
  images,
  imageAlt,
  eyebrow,
  title,
  subtitle,
  primaryCta,
  secondaryCta,
  intervalMs = 5000,
}: HeroSliderProps) {
  const n = images.length;
  const slides = React.useMemo(
    () => (n > 1 ? [...images, images[0]] : images),
    [images, n],
  );
  const total = slides.length;

  const [index, setIndex] = React.useState(0);
  const [animate, setAnimate] = React.useState(true);

  // Advance one step at a fixed cadence — always forward.
  React.useEffect(() => {
    if (n <= 1) return;
    const id = setInterval(() => setIndex((p) => p + 1), intervalMs);
    return () => clearInterval(id);
  }, [n, intervalMs]);

  // When we land on the appended clone, snap back to the real first slide with
  // no animation once the slide-in has finished.
  React.useEffect(() => {
    if (n <= 1 || index !== n) return;
    const t = setTimeout(() => {
      setAnimate(false);
      setIndex(0);
    }, SLIDE_MS);
    return () => clearTimeout(t);
  }, [index, n]);

  // Re-enable the transition on the frame after a no-animation reset.
  React.useEffect(() => {
    if (animate) return;
    const r = requestAnimationFrame(() =>
      requestAnimationFrame(() => setAnimate(true)),
    );
    return () => cancelAnimationFrame(r);
  }, [animate]);

  const activeDot = n > 1 ? index % n : 0;

  return (
    <section
      className="relative w-full overflow-hidden min-h-[100svh]"
      aria-roledescription="carousel"
    >
      <div
        className="absolute inset-0 flex h-full"
        style={{
          width: `${total * 100}%`,
          transform: `translateX(-${index * (100 / total)}%)`,
          transition: animate ? `transform ${SLIDE_MS}ms cubic-bezier(0.65,0,0.35,1)` : "none",
        }}
      >
        {slides.map((src, i) => (
          <div key={i} className="relative h-full" style={{ width: `${100 / total}%` }}>
            <Image
              src={src}
              alt={i === 0 ? imageAlt : ""}
              fill
              priority={i === 0}
              sizes="100vw"
              className="object-cover"
            />
          </div>
        ))}
      </div>

      {/* Readability overlay */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/25" />

      {/* Static content */}
      <div className="relative z-10">
        <Container size="wide" className="flex min-h-[100svh] flex-col justify-end pb-28 pt-32">
          <div className="max-w-3xl">
            {eyebrow && (
              <p className="mb-5 text-xs uppercase tracking-[0.35em] text-primary">{eyebrow}</p>
            )}
            <h1 className="font-display text-5xl leading-[1.02] text-white md:text-7xl lg:text-8xl">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-6 max-w-2xl text-lg text-white/80 md:text-xl">{subtitle}</p>
            )}
            {(primaryCta || secondaryCta) && (
              <div className="mt-10 flex flex-wrap gap-4">
                {primaryCta && (
                  <BookingCta href={primaryCta.href} size="lg">
                    {primaryCta.label}
                  </BookingCta>
                )}
                {secondaryCta && (
                  <BookingCta href={secondaryCta.href} size="lg" variant="outline">
                    {secondaryCta.label}
                  </BookingCta>
                )}
              </div>
            )}
          </div>
        </Container>
      </div>

      {/* Dots */}
      {n > 1 && (
        <div className="absolute bottom-7 left-1/2 z-20 flex -translate-x-1/2 gap-2.5">
          {images.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Go to slide ${i + 1}`}
              aria-current={i === activeDot}
              onClick={() => {
                setAnimate(true);
                setIndex(i);
              }}
              className={cn(
                "h-2 rounded-full transition-all duration-300",
                i === activeDot ? "w-8 bg-primary" : "w-2 bg-white/50 hover:bg-white/80",
              )}
            />
          ))}
        </div>
      )}
    </section>
  );
}
