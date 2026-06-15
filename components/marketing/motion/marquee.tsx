import * as React from "react";
import { cn } from "@/lib/utils";

type MarqueeProps = {
  items: string[];
  className?: string;
};

/**
 * CSS-only marquee. Duplicates content to enable seamless looping.
 * Pure server component — no JS needed.
 */
export function Marquee({ items, className }: MarqueeProps) {
  if (!items.length) return null;
  const doubled = [...items, ...items];
  return (
    <div className={cn("relative overflow-hidden border-y border-white/5 py-6", className)}>
      <div className="gl-marquee-track flex gap-12 whitespace-nowrap will-change-transform">
        {doubled.map((label, i) => (
          <span
            key={`${label}-${i}`}
            className="font-display text-3xl md:text-5xl text-text/70 inline-flex items-center gap-12"
          >
            {label}
            <span aria-hidden="true" className="text-primary/60 text-2xl">◆</span>
          </span>
        ))}
      </div>
    </div>
  );
}
