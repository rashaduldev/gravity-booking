import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionary";
import { t, tList, tValue } from "@/lib/i18n/t";
import { getMarketingTenant, getMarketingTenantSlug } from "@/lib/marketing/tenant";
import { listMarketingTestimonials } from "@/lib/marketing/content";
import { resolveTours } from "@/lib/marketing/resolve";
import { PHOTOS } from "@/lib/marketing/photos";
import { formatPrice } from "@/lib/i18n/format";
import { Section } from "@/components/marketing/shell/section";
import { Container } from "@/components/marketing/shell/container";
import { HeroSlider } from "@/components/marketing/blocks/hero-slider";
import { StatsStrip } from "@/components/marketing/blocks/stats-strip";
import { Marquee } from "@/components/marketing/motion/marquee";
import { AboutSplit } from "@/components/marketing/blocks/about-split";
import { CategoryCards } from "@/components/marketing/blocks/category-cards";
import { VideoBand } from "@/components/marketing/blocks/video-band";
import { TourStripe } from "@/components/marketing/blocks/tour-stripe";
import { TestimonialsStrip } from "@/components/marketing/blocks/testimonials-strip";
import { CtaBand } from "@/components/marketing/blocks/cta-band";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const dict = await getDictionary(lang);
  return {
    title: t(dict, "home.meta.title"),
    description: t(dict, "home.meta.description"),
  };
}

const FEATURED_ORDER = [
  "highline-traverse",
  "northern-flowlines",
  "central-icons",
] as const;

export default async function HomePage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = await getDictionary(lang);

  const tenant = await getMarketingTenant();
  const tenantSlug = getMarketingTenantSlug();
  const currency = tenant?.currency ?? "USD";

  const tours = await resolveTours({
    tenantId: tenant?.id ?? null,
    tenantSlug,
    currency,
    lang,
    dictionary: dict,
  });

  const featured = FEATURED_ORDER
    .map((slug) => tours.find((x) => x.slug === slug))
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const testimonialsCms = tenant ? await listMarketingTestimonials(tenant.id) : [];
  const testimonialsFallback = [
    {
      id: "f1",
      authorName: "Jake Morrison",
      authorRole: "Whistler, Canada",
      quote:
        "The Cotopaxi Black Sand descent was unlike anything I've ridden. The guides knew every line and the shuttle logistics were flawless.",
      rating: 5,
      avatarUrl: PHOTOS.teamAndres,
    },
    {
      id: "f2",
      authorName: "Sarah Lehmann",
      authorRole: "Innsbruck, Austria",
      quote:
        "Full Ecuador Enduro was the trip of a lifetime. Seven days from Quito to Cuenca, incredible trails and a support crew that went above and beyond.",
      rating: 5,
      avatarUrl: PHOTOS.teamMaria,
    },
    {
      id: "f3",
      authorName: "Marco Díaz",
      authorRole: "Medellín, Colombia",
      quote:
        "As a solo rider I was nervous about joining a group. The Gravity Lines team made me feel at home from day one. Baños Cloud Forest is a must.",
      rating: 5,
      avatarUrl: PHOTOS.teamDiego,
    },
  ];
  const testimonials = testimonialsCms.length ? testimonialsCms : testimonialsFallback;

  const stats = tList(dict, "home.stats.items") as unknown as {
    value: number;
    label: string;
  }[];
  const marqueeItems = (tValue<string[]>(dict, "home.marquee.items") ?? []) as string[];

  // Quick Value pillars (Geography / Execution / Local Connection) per the
  // master document. Real terrain photography is paired with each pillar.
  const pillarItems = tList(dict, "home.categories.items") as unknown as {
    title: string;
    body: string;
  }[];
  // Distinct from the expedition stripes below (which use chimborazoDescent /
  // andesToAmazon / cotopaxiBlackSand) so the homepage never repeats a photo.
  const pillarImages = [
    PHOTOS.quitoHeroBg,
    PHOTOS.riobambaBikePark,
    PHOTOS.customPrivateTrip,
  ];
  const pillars = pillarItems.map((p, i) => ({
    title: p.title,
    body: p.body,
    image: pillarImages[i % pillarImages.length]!,
  }));

  // Tour-stripe layout: Highline LEFT, Northern Flowlines RIGHT, Central Icons LEFT.
  const stripeReverse: Record<string, boolean> = {
    "highline-traverse": false,
    "northern-flowlines": true,
    "central-icons": false,
  };

  return (
    <>
      <HeroSlider
        images={[PHOTOS.heroBanner1, PHOTOS.heroBanner2]}
        imageAlt={t(dict, "home.hero.title")}
        eyebrow={t(dict, "home.hero.eyebrow")}
        title={t(dict, "home.hero.title")}
        subtitle={t(dict, "home.hero.subtitle")}
        primaryCta={{ label: t(dict, "home.hero.primaryCta"), href: `/${lang}/servicios` }}
        secondaryCta={{
          label: t(dict, "home.hero.secondaryCta"),
          href: t(dict, "common.contact.whatsappLink"),
        }}
      />

      <Section tone="surface" size="sm">
        <Container size="wide">
          <StatsStrip title={t(dict, "home.stats.title")} items={stats} />
        </Container>
      </Section>

      {pillars.length > 0 && (
        <Section size="default">
          <Container size="wide">
            <CategoryCards
              eyebrow={t(dict, "home.categories.eyebrow")}
              title={t(dict, "home.categories.title")}
              subtitle={t(dict, "home.categories.subtitle")}
              items={pillars}
            />
          </Container>
        </Section>
      )}

      <Section size="default">
        <Container size="wide">
          <AboutSplit
            image={PHOTOS.aboutPreview}
            imageAlt={t(dict, "home.aboutPreview.title")}
            eyebrow={t(dict, "home.aboutPreview.eyebrow")}
            title={t(dict, "home.aboutPreview.title")}
            paragraphs={[
              t(dict, "home.aboutPreview.body1"),
              t(dict, "home.aboutPreview.body2"),
            ]}
            cta={{ label: t(dict, "home.aboutPreview.cta"), href: `/${lang}/nosotros` }}
          />
        </Container>
      </Section>

      <Marquee items={marqueeItems} />

      <VideoBand
        src="/videos/andes-ridge.mp4"
        poster="/photos/scenic/andes-ridge-poster.webp"
        eyebrow={t(dict, "common.nav.about")}
        title={t(dict, "home.parallax.title")}
        subtitle={t(dict, "home.parallax.subtitle")}
      />

      {featured.map((tour, i) => (
        <TourStripe
          key={tour.slug}
          image={tour.image}
          imageAlt={tour.name}
          eyebrow={tour.category}
          title={tour.name}
          body={tour.description}
          reverse={stripeReverse[tour.slug] ?? false}
          priority={i === 0}
          meta={[
            { label: t(dict, "common.common.location"), value: tour.location },
            { label: t(dict, "common.common.duration"), value: tour.duration },
          ]}
          priceLabel={tour.priceFrom ? t(dict, "tours.pricing.from") : undefined}
          priceValue={
            tour.priceFrom
              ? formatPrice(tour.priceFrom, tour.currency, lang)
              : t(dict, "tours.pricing.quote")
          }
          primaryCta={{ label: t(dict, "common.cta.bookNow"), href: tour.ctaUrl }}
          secondaryCta={{
            label: t(dict, "common.cta.viewTour"),
            href: `/${lang}/servicios/${tour.slug}`,
          }}
        />
      ))}

      <Section tone="surface" size="default">
        <Container size="wide">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs uppercase tracking-[0.3em] text-primary mb-4">
              {t(dict, "home.testimonials.eyebrow")}
            </p>
            <h2 className="font-display text-4xl md:text-5xl text-text">
              {t(dict, "home.testimonials.title")}
            </h2>
            <p className="mt-4 text-muted">{t(dict, "home.testimonials.subtitle")}</p>
          </div>
          <TestimonialsStrip items={testimonials} />
        </Container>
      </Section>

      <CtaBand
        layout="split"
        imagePosition="right"
        image={PHOTOS.galleryExtra}
        imageAlt={t(dict, "home.cta.title")}
        eyebrow={t(dict, "home.cta.eyebrow")}
        title={t(dict, "home.cta.title")}
        body={t(dict, "home.cta.body")}
        primaryCta={{ label: t(dict, "home.cta.primary"), href: `/${lang}/contacto` }}
        secondaryCta={{
          label: t(dict, "home.cta.secondary"),
          href: t(dict, "common.contact.whatsappLink"),
        }}
      />
    </>
  );
}
