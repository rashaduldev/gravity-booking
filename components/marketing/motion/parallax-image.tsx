"use client";
import * as React from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import type { ImageSrc } from "@/lib/marketing/photos";

type ParallaxImageProps = {
  src: ImageSrc;
  alt: string;
  className?: string;
  innerClassName?: string;
  /** Max translateY in px. Default 40 (subtle). */
  strength?: number;
  priority?: boolean;
  /** Apply a dark overlay for legibility when text sits on top. */
  withOverlay?: boolean;
  /** Override the `sizes` attribute. Default `100vw` (true full-bleed). */
  sizes?: string;
};

/**
 * Subtle parallax: the inner image translates vertically against scroll.
 * Listener only runs while in view (IntersectionObserver) and respects
 * prefers-reduced-motion. No external library.
 */
export function ParallaxImage({
  src,
  alt,
  className,
  innerClassName,
  strength = 40,
  priority = false,
  withOverlay = false,
  sizes = "100vw",
}: ParallaxImageProps) {
  const wrapperRef = React.useRef<HTMLDivElement>(null);
  const innerRef = React.useRef<HTMLDivElement>(null);
  const visibleRef = React.useRef(false);
  const rafRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    const wrapper = wrapperRef.current;
    const inner = innerRef.current;
    if (!wrapper || !inner) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;

    const update = () => {
      rafRef.current = null;
      if (!visibleRef.current) return;
      const rect = wrapper.getBoundingClientRect();
      const viewportH = window.innerHeight || 1;
      // Progress goes from -1 (wrapper bottom at viewport top) to 1 (wrapper top at viewport bottom).
      const progress =
        (rect.top + rect.height / 2 - viewportH / 2) / (viewportH / 2 + rect.height / 2);
      const clamped = Math.max(-1, Math.min(1, progress));
      const offset = -clamped * strength;
      inner.style.transform = `translate3d(0, ${offset.toFixed(2)}px, 0)`;
    };

    const onScroll = () => {
      if (rafRef.current != null) return;
      rafRef.current = window.requestAnimationFrame(update);
    };

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          visibleRef.current = e.isIntersecting;
          if (e.isIntersecting) update();
        }
      },
      { threshold: 0 },
    );
    io.observe(wrapper);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    update();

    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    };
  }, [strength]);

  return (
    <div ref={wrapperRef} className={cn("gl-parallax", className)}>
      <div ref={innerRef} className={cn("gl-parallax-inner", innerClassName)}>
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          className="object-cover"
          priority={priority}
        />
      </div>
      {withOverlay && (
        <div aria-hidden className="absolute inset-0 pointer-events-none bg-black/90" />
      )}
    </div>
  );
}
