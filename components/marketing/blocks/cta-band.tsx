import { ParallaxImage } from "../motion/parallax-image";
import { Reveal } from "../motion/reveal";
import { Container } from "../shell/container";
import { BookingCta } from "../shell/booking-cta";
import { cn } from "@/lib/utils";
import type { ImageSrc } from "@/lib/marketing/photos";

type CtaBandProps = {
  image?: ImageSrc;
  imageAlt?: string;
  eyebrow?: string;
  title: string;
  body: string;
  primaryCta?: { label: string; href: string };
  secondaryCta?: { label: string; href: string };
  /** "fullbleed" (default) = image behind text with overlay.
   *  "split" = side-by-side image + content card. */
  layout?: "fullbleed" | "split";
  /** Side the image sits on when layout="split". Defaults to "right". */
  imagePosition?: "left" | "right";
};

export function CtaBand({
  image,
  imageAlt,
  eyebrow,
  title,
  body,
  primaryCta,
  secondaryCta,
  layout = "fullbleed",
  imagePosition = "right",
}: CtaBandProps) {
  if (layout === "split") {
    const imageRight = imagePosition === "right";
    return (
      <section className="relative w-full overflow-hidden border-y border-white/5">
        <div className="grid lg:grid-cols-12 min-h-[70vh] lg:min-h-[80vh]">
          <div
            className={cn(
              "gl-image-zoom relative lg:col-span-6",
              imageRight ? "lg:order-2" : "lg:order-1",
            )}
          >
            {image && (
              <ParallaxImage
                src={image}
                alt={imageAlt ?? ""}
                className="absolute inset-0"
                strength={40}
                sizes="(min-width: 1024px) 50vw, 100vw"
              />
            )}
            <div className="relative h-[55vh] lg:h-full" />
          </div>

          <div
            className={cn(
              "lg:col-span-6 bg-bg flex items-center",
              imageRight ? "lg:order-1" : "lg:order-2",
            )}
          >
            <Container className="py-16 lg:py-24">
              <Reveal>
                {eyebrow && (
                  <p className="text-xs uppercase tracking-[0.3em] text-primary mb-4">
                    {eyebrow}
                  </p>
                )}
                <h2 className="font-display text-4xl md:text-5xl lg:text-6xl text-text leading-tight">
                  {title}
                </h2>
                <p className="mt-5 text-muted text-base md:text-lg leading-relaxed">
                  {body}
                </p>
                {(primaryCta || secondaryCta) && (
                  <div className="mt-10 flex flex-wrap gap-3">
                    {primaryCta && (
                      <BookingCta href={primaryCta.href} size="lg">
                        {primaryCta.label}
                      </BookingCta>
                    )}
                    {secondaryCta && (
                      <BookingCta
                        href={secondaryCta.href}
                        size="lg"
                        variant="outline"
                        openInNewTab={secondaryCta.href.startsWith("http")}
                      >
                        {secondaryCta.label}
                      </BookingCta>
                    )}
                  </div>
                )}
              </Reveal>
            </Container>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="relative overflow-hidden">
      <div className="relative min-h-[60vh] flex items-center">
        {image && (
          <ParallaxImage
            src={image}
            alt={imageAlt ?? ""}
            className="absolute inset-0"
            strength={40}
            withOverlay
          />
        )}
        {!image && <div className="absolute inset-0 bg-[#070708]" />}
        <Container size="wide" className="relative z-10 py-24">
          <div className="max-w-3xl">
            <Reveal>
              {eyebrow && (
                <p className="text-xs uppercase tracking-[0.3em] text-primary mb-4">{eyebrow}</p>
              )}
              <h2 className="font-display text-4xl md:text-6xl text-white leading-tight">{title}</h2>
              <p className="mt-5 text-white/80 text-lg max-w-2xl">{body}</p>
              {(primaryCta || secondaryCta) && (
                <div className="mt-10 flex flex-wrap gap-3">
                  {primaryCta && (
                    <BookingCta href={primaryCta.href} size="lg">
                      {primaryCta.label}
                    </BookingCta>
                  )}
                  {secondaryCta && (
                    <BookingCta
                      href={secondaryCta.href}
                      size="lg"
                      variant="outline"
                      openInNewTab={secondaryCta.href.startsWith("http")}
                    >
                      {secondaryCta.label}
                    </BookingCta>
                  )}
                </div>
              )}
            </Reveal>
          </div>
        </Container>
      </div>
    </section>
  );
}
