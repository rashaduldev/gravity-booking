import Image from "next/image";
import { Reveal } from "../motion/reveal";
import type { ImageSrc } from "@/lib/marketing/photos";

export type TestimonialItem = {
  id: string;
  authorName: string;
  authorRole: string | null;
  quote: string;
  rating: number;
  avatarUrl: ImageSrc | null;
};

type TestimonialsStripProps = {
  items: TestimonialItem[];
};

export function TestimonialsStrip({ items }: TestimonialsStripProps) {
  if (!items.length) return null;
  return (
    <div className="grid gap-6 md:grid-cols-3">
      {items.slice(0, 3).map((tst, i) => (
        <Reveal key={tst.id} delay={i * 80}>
          <figure className="gl-lift gl-ring rounded-2xl border border-white/8 bg-card p-8 h-full flex flex-col">
            <div aria-label={`${tst.rating} of 5`} className="text-primary text-sm mb-4 tracking-widest">
              {"★".repeat(Math.max(0, Math.min(5, tst.rating)))}
              <span className="text-text/20">{"★".repeat(Math.max(0, 5 - tst.rating))}</span>
            </div>
            <blockquote className="font-display text-xl text-text leading-snug">
              “{tst.quote}”
            </blockquote>
            <figcaption className="mt-6 flex items-center gap-3 pt-6 border-t border-white/5">
              {tst.avatarUrl ? (
                <Image
                  src={tst.avatarUrl}
                  alt={tst.authorName}
                  width={40}
                  height={40}
                  className="rounded-full object-cover"
                />
              ) : (
                <span className="w-10 h-10 rounded-full bg-primary/20 text-primary flex items-center justify-center text-sm font-medium">
                  {tst.authorName[0]}
                </span>
              )}
              <div>
                <p className="text-sm font-medium text-text">{tst.authorName}</p>
                {tst.authorRole && (
                  <p className="text-xs text-muted">{tst.authorRole}</p>
                )}
              </div>
            </figcaption>
          </figure>
        </Reveal>
      ))}
    </div>
  );
}
