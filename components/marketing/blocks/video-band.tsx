import { Reveal } from "../motion/reveal";
import { Container } from "../shell/container";

type VideoBandProps = {
  /** Path under /public, e.g. "/videos/andes-ridge.mp4". */
  src: string;
  /** Poster image path under /public, shown until the video paints. */
  poster: string;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  align?: "left" | "center";
};

/**
 * Full-bleed band with a muted, looping background video (client drone
 * footage). `object-cover` keeps it constrained — no overflow at any size.
 * Autoplays muted+inline (allowed on mobile); the poster covers slow loads.
 */
export function VideoBand({
  src,
  poster,
  eyebrow,
  title,
  subtitle,
  align = "center",
}: VideoBandProps) {
  return (
    <section className="relative w-full overflow-hidden border-y border-white/5 min-h-[70vh] flex items-center">
      <video
        className="absolute inset-0 h-full w-full object-cover"
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        poster={poster}
        aria-hidden
      >
        <source src={src} type="video/mp4" />
      </video>
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/55 to-black/40" />

      <Container size="wide" className="relative z-10 py-28">
        <div className={align === "center" ? "max-w-3xl mx-auto text-center" : "max-w-3xl"}>
          <Reveal>
            {eyebrow && (
              <p className="text-xs uppercase tracking-[0.35em] text-primary mb-5">{eyebrow}</p>
            )}
            <h2 className="font-display text-4xl md:text-6xl lg:text-7xl text-white leading-[1.05]">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-6 text-lg md:text-xl text-white/80 max-w-2xl mx-auto">{subtitle}</p>
            )}
          </Reveal>
        </div>
      </Container>
    </section>
  );
}
