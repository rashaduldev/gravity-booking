import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionary";
import { t, tList } from "@/lib/i18n/t";
import { getMarketingTenant, getMarketingTenantSlug } from "@/lib/marketing/tenant";
import { resolveTours } from "@/lib/marketing/resolve";
import { PHOTOS } from "@/lib/marketing/photos";
import { formatPrice } from "@/lib/i18n/format";
import { Section } from "@/components/marketing/shell/section";
import { Container } from "@/components/marketing/shell/container";
import { HeroFullwidth } from "@/components/marketing/blocks/hero-fullwidth";
import { ToursGrid, type TourGridItem } from "@/components/marketing/blocks/tours-grid";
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
    title: t(dict, "tours.meta.title"),
    description: t(dict, "tours.meta.description"),
  };
}

const CATEGORY_TO_FILTER: Record<string, string> = {
  Expedition: "expedition",
  Expedición: "expedition",
  Expédition: "expedition",
  Privado: "private",
  Private: "private",
  Privé: "private",
  Privat: "private",
};

export default async function ToursPage({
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

  const filters = [
    { key: "all", label: t(dict, "tours.filters.all") },
    { key: "expedition", label: t(dict, "tours.filters.expedition") },
    { key: "private", label: t(dict, "tours.filters.private") },
  ];

  const items: TourGridItem[] = tours.map((tour) => ({
    slug: tour.slug,
    href: `/${lang}/servicios/${tour.slug}`,
    image: tour.image,
    imageAlt: tour.name,
    category: tour.category,
    name: tour.name,
    summary: tour.summary,
    priceLabel: tour.priceFrom ? t(dict, "tours.pricing.from") : undefined,
    priceValue: tour.priceFrom
      ? formatPrice(tour.priceFrom, tour.currency, lang)
      : t(dict, "tours.pricing.quote"),
    meta: [
      { label: t(dict, "common.common.location"), value: tour.location },
      { label: t(dict, "common.common.duration"), value: tour.duration },
    ],
    filterKey: CATEGORY_TO_FILTER[tour.category] ?? "all",
  }));

  const steps = tList(dict, "tours.process.steps") as unknown as {
    number: string;
    title: string;
    body: string;
  }[];

  return (
    <>
      <HeroFullwidth
        image={PHOTOS.cotopaxiBlackSand}
        imageAlt={t(dict, "tours.hero.title")}
        eyebrow={t(dict, "tours.hero.eyebrow")}
        title={t(dict, "tours.hero.title")}
        subtitle={t(dict, "tours.hero.subtitle")}
        height="short"
      />

      <Section size="default">
        <Container size="wide">
          <ToursGrid items={items} filters={filters} />
        </Container>
      </Section>

      <Section tone="surface" size="default">
        <Container size="wide">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <p className="text-xs uppercase tracking-[0.3em] text-primary mb-4">
              {t(dict, "tours.process.eyebrow")}
            </p>
            <h2 className="font-display text-4xl md:text-5xl text-text">
              {t(dict, "tours.process.title")}
            </h2>
            <p className="mt-4 text-muted">{t(dict, "tours.process.subtitle")}</p>
          </div>
          <ol className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step) => (
              <li
                key={step.number as unknown as string}
                className="relative rounded-2xl border border-white/8 bg-card p-8"
              >
                <span className="font-display text-5xl text-primary/40 leading-none">
                  {step.number as unknown as string}
                </span>
                <h3 className="mt-6 font-display text-2xl text-text">
                  {step.title as unknown as string}
                </h3>
                <p className="mt-3 text-sm text-muted leading-relaxed">
                  {step.body as unknown as string}
                </p>
              </li>
            ))}
          </ol>
        </Container>
      </Section>

      <CtaBand
        image={PHOTOS.andesToAmazon}
        imageAlt=""
        title={t(dict, "tours.cta.title")}
        body={t(dict, "tours.cta.body")}
        primaryCta={{ label: t(dict, "tours.cta.primary"), href: `/${lang}/contacto` }}
        secondaryCta={{
          label: t(dict, "tours.cta.secondary"),
          href: t(dict, "common.contact.whatsappLink"),
        }}
      />
    </>
  );
}
