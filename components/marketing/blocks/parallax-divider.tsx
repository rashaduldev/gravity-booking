import { ParallaxImage } from "../motion/parallax-image";
import type { ImageSrc } from "@/lib/marketing/photos";
import { Reveal } from "../motion/reveal";
import { Container } from "../shell/container";

type ParallaxDividerProps = {
  image: ImageSrc;
  imageAlt?: string;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  align?: "left" | "center";
};

export function ParallaxDivider({
  image,
  imageAlt = "",
  eyebrow,
  title,
  subtitle,
  align = "center",
}: ParallaxDividerProps) {
  return (
    <section className="relative w-full overflow-hidden border-y border-white/5 min-h-[70vh] flex items-center">
      <ParallaxImage
        src={image}
        alt={imageAlt}
        className="absolute inset-0"
        strength={70}
        withOverlay
      />
      <Container size="wide" className="relative z-10 py-28">
        <div className={align === "center" ? "max-w-3xl mx-auto text-center" : "max-w-3xl"}>
          <Reveal>
            {eyebrow && (
              <p className="text-xs uppercase tracking-[0.35em] text-primary mb-5">
                {eyebrow}
              </p>
            )}
            <h2 className="font-display text-4xl md:text-6xl lg:text-7xl text-white leading-[1.05]">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-6 text-lg md:text-xl text-white/80 max-w-2xl mx-auto">
                {subtitle}
              </p>
            )}
          </Reveal>
        </div>
      </Container>
    </section>
  );
}
