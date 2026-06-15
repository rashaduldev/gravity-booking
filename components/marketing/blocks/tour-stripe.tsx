import Link from "next/link";
import type { Route } from "next";
import { ParallaxImage } from "../motion/parallax-image";
import { Reveal } from "../motion/reveal";
import { Container } from "../shell/container";
import { BookingCta } from "../shell/booking-cta";
import { cn } from "@/lib/utils";
import type { ImageSrc } from "@/lib/marketing/photos";

type TourStripeProps = {
  image: ImageSrc;
  imageAlt: string;
  eyebrow?: string;
  title: string;
  body: string;
  meta?: { label: string; value: string }[];
  priceLabel?: string;
  priceValue?: string;
  primaryCta?: { label: string; href: string };
  secondaryCta?: { label: string; href: string };
  reverse?: boolean;
  /** Eager-load the image (use for the first stripe above the fold). */
  priority?: boolean;
};

export function TourStripe({
  image,
  imageAlt,
  eyebrow,
  title,
  body,
  meta,
  priceLabel,
  priceValue,
  primaryCta,
  secondaryCta,
  reverse = false,
  priority = false,
}: TourStripeProps) {
  return (
    <section className="relative w-full overflow-hidden border-y border-white/5">
      <div className={cn("grid lg:grid-cols-12 min-h-[80vh] lg:min-h-[90vh]")}>
        <div
          className={cn(
            "gl-image-zoom relative lg:col-span-7",
            reverse ? "lg:order-2" : "lg:order-1",
          )}
        >
          <ParallaxImage
            src={image}
            alt={imageAlt}
            className="absolute inset-0"
            strength={40}
            priority={priority}
            sizes="(min-width: 1024px) 58vw, 100vw"
          />
          <div className="relative h-[55vh] lg:h-full" />
        </div>

        <div
          className={cn(
            "lg:col-span-5 bg-bg flex items-center",
            reverse ? "lg:order-1" : "lg:order-2",
          )}
        >
          <Container className="py-16 lg:py-24">
            <Reveal>
              {eyebrow && (
                <p className="text-xs uppercase tracking-[0.3em] text-primary mb-4">{eyebrow}</p>
              )}
              <h2 className="font-display text-4xl md:text-5xl lg:text-6xl leading-tight text-text">
                {title}
              </h2>
              <p className="mt-6 text-base md:text-lg text-muted leading-relaxed">{body}</p>

              {meta && meta.length > 0 && (
                <dl className="mt-8 grid grid-cols-2 gap-4">
                  {meta.map((m) => (
                    <div key={m.label} className="border-l-2 border-primary/60 pl-3">
                      <dt className="text-[10px] uppercase tracking-widest text-muted">{m.label}</dt>
                      <dd className="mt-1 text-sm font-medium text-text">{m.value}</dd>
                    </div>
                  ))}
                </dl>
              )}

              {priceValue && (
                <div className="mt-8 flex items-baseline gap-2">
                  {priceLabel && (
                    <span className="text-xs uppercase tracking-widest text-muted">{priceLabel}</span>
                  )}
                  <span className="font-display text-3xl text-primary">{priceValue}</span>
                </div>
              )}

              <div className="mt-10 flex flex-wrap gap-3">
                {primaryCta && (
                  <BookingCta href={primaryCta.href} size="md">
                    {primaryCta.label}
                  </BookingCta>
                )}
                {secondaryCta &&
                  (secondaryCta.href.startsWith("http") ? (
                    <BookingCta href={secondaryCta.href} size="md" variant="outline" openInNewTab>
                      {secondaryCta.label}
                    </BookingCta>
                  ) : (
                    <Link
                      href={secondaryCta.href as Route}
                      className="gl-shine inline-flex items-center justify-center rounded-full border border-white/15 bg-white/5 px-6 h-11 text-sm font-medium text-text hover:border-primary hover:bg-white/10 hover:-translate-y-0.5 transition-all duration-300"
                    >
                      {secondaryCta.label}
                    </Link>
                  ))}
              </div>
            </Reveal>
          </Container>
        </div>
      </div>
    </section>
  );
}
