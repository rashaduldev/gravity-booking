import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import type { Route } from "next";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionary";
import { t } from "@/lib/i18n/t";
import { getMarketingTenant, getMarketingTenantSlug } from "@/lib/marketing/tenant";
import { resolveTours, findTour } from "@/lib/marketing/resolve";
import { PHOTOS } from "@/lib/marketing/photos";
import { formatPrice } from "@/lib/i18n/format";
import { Section } from "@/components/marketing/shell/section";
import { Container } from "@/components/marketing/shell/container";
import { BookingCta } from "@/components/marketing/shell/booking-cta";
import { HeroFullwidth } from "@/components/marketing/blocks/hero-fullwidth";
import { TourStripe } from "@/components/marketing/blocks/tour-stripe";
import { CtaBand } from "@/components/marketing/blocks/cta-band";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!isLocale(lang)) return {};
  const dict = await getDictionary(lang);
  const tenant = await getMarketingTenant();
  const tenantSlug = getMarketingTenantSlug();
  const tours = await resolveTours({
    tenantId: tenant?.id ?? null,
    tenantSlug,
    currency: tenant?.currency ?? "USD",
    lang,
    dictionary: dict,
  });
  const tour = findTour(tours, slug);
  if (!tour) return {};
  return {
    title: `${tour.name} · Gravity Lines`,
    description: tour.summary,
  };
}

export default async function TourPage({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}) {
  const { lang, slug } = await params;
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
  const tour = findTour(tours, slug);
  if (!tour) notFound();

  const related = tours.filter((x) => x.slug !== tour.slug).slice(0, 2);

  const priceDisplay = tour.priceFrom
    ? formatPrice(tour.priceFrom, tour.currency, lang)
    : t(dict, "tours.pricing.quote");

  return (
    <>
      <HeroFullwidth
        image={tour.image}
        imageAlt={tour.name}
        eyebrow={tour.category}
        title={tour.name}
        subtitle={tour.summary}
        height="default"
        primaryCta={{ label: t(dict, "common.cta.bookNow"), href: tour.ctaUrl }}
        secondaryCta={{
          label: t(dict, "common.cta.whatsappShort"),
          href: t(dict, "common.contact.whatsappLink"),
        }}
      />

      <Section size="default">
        <Container size="wide">
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="text-xs uppercase tracking-[0.3em] text-primary mb-4">
                {t(dict, "tours.hero.eyebrow")}
              </p>
              <h2 className="font-display text-4xl md:text-5xl text-text leading-tight">
                {tour.name}
              </h2>
              <p className="mt-6 text-lg text-muted leading-relaxed whitespace-pre-line">
                {tour.description}
              </p>

              <div className="mt-10">
                <h3 className="font-display text-2xl text-text mb-5">
                  {t(dict, "common.common.includes")}
                </h3>
                <ul className="space-y-3">
                  {tour.includes.map((line) => (
                    <li
                      key={line}
                      className="flex items-start gap-3 text-sm md:text-base text-text/85"
                    >
                      <span className="mt-2 inline-block h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <aside className="lg:col-span-5">
              <div className="sticky top-28 rounded-2xl border border-white/8 bg-card p-8">
                <div className="flex items-baseline gap-2">
                  {tour.priceFrom && (
                    <span className="text-xs uppercase tracking-widest text-muted">
                      {t(dict, "tours.pricing.from")}
                    </span>
                  )}
                  <span className="font-display text-4xl text-primary">{priceDisplay}</span>
                </div>

                <dl className="mt-8 grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <dt className="text-[10px] uppercase tracking-widest text-muted">
                      {t(dict, "common.common.location")}
                    </dt>
                    <dd className="mt-1 text-text">{tour.location}</dd>
                  </div>
                  <div>
                    <dt className="text-[10px] uppercase tracking-widest text-muted">
                      {t(dict, "common.common.duration")}
                    </dt>
                    <dd className="mt-1 text-text">{tour.duration}</dd>
                  </div>
                  <div>
                    <dt className="text-[10px] uppercase tracking-widest text-muted">
                      {t(dict, "common.common.difficulty")}
                    </dt>
                    <dd className="mt-1 text-text">{tour.difficulty}</dd>
                  </div>
                  <div>
                    <dt className="text-[10px] uppercase tracking-widest text-muted">
                      {t(dict, "common.nav.tours")}
                    </dt>
                    <dd className="mt-1 text-text">{tour.category}</dd>
                  </div>
                </dl>

                <div className="mt-8 flex flex-col gap-3">
                  <BookingCta href={tour.ctaUrl} size="lg">
                    {t(dict, "common.cta.book")}
                  </BookingCta>
                  <BookingCta
                    href={t(dict, "common.contact.whatsappLink")}
                    size="lg"
                    variant="outline"
                    openInNewTab
                  >
                    {t(dict, "common.cta.whatsapp")}
                  </BookingCta>
                </div>

                <p className="mt-6 text-xs text-muted text-center">
                  {t(dict, "common.contact.responseHint")}
                </p>
              </div>
            </aside>
          </div>
        </Container>
      </Section>

      {related.length > 0 && (
        <>
          <Section tone="surface" size="sm">
            <Container size="wide">
              <div className="text-center max-w-2xl mx-auto">
                <p className="text-xs uppercase tracking-[0.3em] text-primary mb-4">
                  {t(dict, "common.cta.exploreTours")}
                </p>
                <h2 className="font-display text-4xl text-text">
                  {t(dict, "common.cta.viewAllTours")}
                </h2>
              </div>
            </Container>
          </Section>

          {related.map((r, i) => (
            <TourStripe
              key={r.slug}
              image={r.image}
              imageAlt={r.name}
              eyebrow={r.category}
              title={r.name}
              body={r.summary}
              reverse={i % 2 === 1}
              meta={[
                { label: t(dict, "common.common.location"), value: r.location },
                { label: t(dict, "common.common.duration"), value: r.duration },
              ]}
              priceLabel={r.priceFrom ? t(dict, "tours.pricing.from") : undefined}
              priceValue={
                r.priceFrom
                  ? formatPrice(r.priceFrom, r.currency, lang)
                  : t(dict, "tours.pricing.quote")
              }
              primaryCta={{ label: t(dict, "common.cta.bookNow"), href: r.ctaUrl }}
              secondaryCta={{
                label: t(dict, "common.cta.viewTour"),
                href: `/${lang}/servicios/${r.slug}`,
              }}
            />
          ))}
        </>
      )}

      <Section size="sm">
        <Container size="wide">
          <Link
            href={`/${lang}/servicios` as Route}
            className="inline-flex items-center gap-2 text-sm uppercase tracking-widest text-muted hover:text-primary transition-colors"
          >
            ← {t(dict, "common.common.back")}
          </Link>
        </Container>
      </Section>

      <CtaBand
        image={PHOTOS.chimborazoDescent}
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
