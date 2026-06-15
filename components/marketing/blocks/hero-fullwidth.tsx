import { ParallaxImage } from "../motion/parallax-image";
import { Reveal } from "../motion/reveal";
import { Container } from "../shell/container";
import { BookingCta } from "../shell/booking-cta";
import { cn } from "@/lib/utils";
import type { ImageSrc } from "@/lib/marketing/photos";

type HeroFullwidthProps = {
  image: ImageSrc;
  imageAlt: string;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  primaryCta?: { label: string; href: string };
  secondaryCta?: { label: string; href: string };
  align?: "left" | "center";
  height?: "tall" | "default" | "short";
};

const heights = {
  tall: "min-h-[100svh]",
  default: "min-h-[85svh]",
  short: "min-h-[60svh]",
} as const;

export function HeroFullwidth({
  image,
  imageAlt,
  eyebrow,
  title,
  subtitle,
  primaryCta,
  secondaryCta,
  align = "left",
  height = "tall",
}: HeroFullwidthProps) {
  return (
    <section className={cn("relative w-full overflow-hidden", heights[height])}>
      <ParallaxImage src={image} alt={imageAlt} className="absolute inset-0" priority withOverlay strength={60} />
      <div className="relative z-10 h-full">
        <Container size="wide" className={cn("flex h-full flex-col justify-end pb-24 pt-32", heights[height])}>
          <div className={cn("max-w-3xl", align === "center" && "mx-auto text-center")}>
            {eyebrow && (
              <Reveal>
                <p className="text-xs uppercase tracking-[0.35em] text-primary mb-5">{eyebrow}</p>
              </Reveal>
            )}
            <Reveal delay={80}>
              <h1 className="font-display text-5xl md:text-7xl lg:text-8xl leading-[1.02] text-white">
                {title}
              </h1>
            </Reveal>
            {subtitle && (
              <Reveal delay={160}>
                <p className="mt-6 text-lg md:text-xl text-white/80 max-w-2xl">{subtitle}</p>
              </Reveal>
            )}
            {(primaryCta || secondaryCta) && (
              <Reveal delay={240}>
                <div className={cn("mt-10 flex flex-wrap gap-4", align === "center" && "justify-center")}>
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
              </Reveal>
            )}
          </div>
        </Container>
      </div>
    </section>
  );
}
