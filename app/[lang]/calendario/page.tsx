import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import type { Route } from "next";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionary";
import { t } from "@/lib/i18n/t";
import { getMarketingTenant, getMarketingTenantSlug } from "@/lib/marketing/tenant";
import { resolveTours } from "@/lib/marketing/resolve";
import { PHOTOS } from "@/lib/marketing/photos";
import { Section } from "@/components/marketing/shell/section";
import { Container } from "@/components/marketing/shell/container";
import { HeroFullwidth } from "@/components/marketing/blocks/hero-fullwidth";
import { CtaBand } from "@/components/marketing/blocks/cta-band";
import { Reveal } from "@/components/marketing/motion/reveal";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const dict = await getDictionary(lang);
  return {
    title: t(dict, "tours.calendar.meta.title"),
    description: t(dict, "tours.calendar.meta.description"),
  };
}

export default async function CalendarPage({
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

  return (
    <>
      <HeroFullwidth
        image={PHOTOS.andesToAmazon}
        imageAlt={t(dict, "tours.calendar.hero.title")}
        eyebrow={t(dict, "tours.calendar.hero.eyebrow")}
        title={t(dict, "tours.calendar.hero.title")}
        subtitle={t(dict, "tours.calendar.hero.subtitle")}
        height="short"
      />

      <Section size="default">
        <Container size="default">
          <div className="rounded-2xl border border-primary/30 bg-card p-8 md:p-10 text-center max-w-3xl mx-auto">
            <p className="text-xs uppercase tracking-[0.3em] text-primary mb-4">
              {t(dict, "common.common.soon")}
            </p>
            <h2 className="font-display text-3xl md:text-4xl text-text">
              {t(dict, "tours.calendar.status.title")}
            </h2>
            <p className="mt-4 text-muted leading-relaxed">
              {t(dict, "tours.calendar.status.body")}
            </p>
            <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
              <Link
                href={`/${lang}/contacto` as Route}
                className="inline-flex items-center justify-center h-12 px-7 rounded-full bg-primary text-white text-sm uppercase tracking-widest font-medium hover:bg-primary-hover transition-colors"
              >
                {t(dict, "tours.calendar.requestDates")}
              </Link>
              <a
                href={t(dict, "common.contact.whatsappLink")}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center h-12 px-7 rounded-full border border-white/15 text-text text-sm uppercase tracking-widest font-medium hover:border-primary hover:text-primary transition-colors"
              >
                {t(dict, "common.cta.whatsappShort")}
              </a>
            </div>
          </div>
        </Container>
      </Section>

      <Section tone="surface" size="default">
        <Container size="wide">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="font-display text-3xl md:text-4xl text-text">
              {t(dict, "tours.calendar.expeditionsTitle")}
            </h2>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {tours.map((tour, i) => (
              <Reveal key={tour.slug} delay={i * 60}>
                <article className="group h-full overflow-hidden rounded-2xl border border-white/8 bg-card flex flex-col">
                  <Link href={`/${lang}/servicios/${tour.slug}` as Route} className="block relative h-48 overflow-hidden">
                    <Image
                      src={tour.image}
                      alt={tour.name}
                      fill
                      sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
                      className="object-cover opacity-80 group-hover:opacity-100 group-hover:scale-105 transition-all duration-700"
                    />
                  </Link>
                  <div className="flex flex-1 flex-col p-6">
                    <p className="text-[10px] uppercase tracking-widest text-primary">
                      {tour.category}
                    </p>
                    <h3 className="mt-2 font-display text-xl text-text">{tour.name}</h3>
                    <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <dt className="text-[10px] uppercase tracking-widest text-muted">
                          {t(dict, "common.common.location")}
                        </dt>
                        <dd className="mt-1 text-text/85">{tour.location}</dd>
                      </div>
                      <div>
                        <dt className="text-[10px] uppercase tracking-widest text-muted">
                          {t(dict, "common.common.duration")}
                        </dt>
                        <dd className="mt-1 text-text/85">{tour.duration}</dd>
                      </div>
                    </dl>
                    <div className="mt-auto pt-6">
                      <Link
                        href={`/${lang}/contacto` as Route}
                        className="inline-flex items-center gap-2 text-sm uppercase tracking-widest text-primary hover:gap-3 transition-all"
                      >
                        {t(dict, "tours.calendar.requestDates")} →
                      </Link>
                    </div>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </Container>
      </Section>

      <CtaBand
        image={PHOTOS.chimborazoDescent}
        imageAlt=""
        title={t(dict, "tours.calendar.cta.title")}
        body={t(dict, "tours.calendar.cta.body")}
        primaryCta={{ label: t(dict, "tours.calendar.cta.primary"), href: `/${lang}/contacto` }}
        secondaryCta={{
          label: t(dict, "tours.calendar.cta.secondary"),
          href: t(dict, "common.contact.whatsappLink"),
        }}
      />
    </>
  );
}
