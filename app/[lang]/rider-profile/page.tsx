import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionary";
import { t, tList, tValue } from "@/lib/i18n/t";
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
    title: t(dict, "rider.meta.title"),
    description: t(dict, "rider.meta.description"),
  };
}

export default async function RiderProfilePage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = await getDictionary(lang);

  const introBody = (tValue<string[]>(dict, "rider.intro.body") ?? []) as string[];
  const sections = tList(dict, "rider.sections") as unknown as {
    title: string;
    body: string;
  }[];

  return (
    <>
      <HeroFullwidth
        image={PHOTOS.riobambaBikePark}
        imageAlt={t(dict, "rider.hero.title")}
        eyebrow={t(dict, "rider.hero.eyebrow")}
        title={t(dict, "rider.hero.title")}
        subtitle={t(dict, "rider.hero.subtitle")}
        height="short"
      />

      <Section size="default">
        <Container size="default">
          <div className="max-w-3xl">
            <p className="text-xs uppercase tracking-[0.3em] text-primary mb-4">
              {t(dict, "rider.intro.eyebrow")}
            </p>
            <h2 className="font-display text-4xl md:text-5xl text-text leading-tight">
              {t(dict, "rider.intro.title")}
            </h2>
            <div className="mt-6 space-y-5">
              {introBody.map((p, i) => (
                <p key={i} className="text-lg text-muted leading-relaxed">
                  {p}
                </p>
              ))}
            </div>
          </div>
        </Container>
      </Section>

      <Section tone="surface" size="default">
        <Container size="wide">
          <div className="grid gap-6 md:grid-cols-2">
            {sections.map((s, i) => (
              <Reveal key={s.title} delay={i * 60}>
                <div className="gl-lift gl-ring h-full rounded-2xl border border-white/8 bg-card p-8">
                  <h3 className="font-display text-2xl text-text">{s.title}</h3>
                  <p className="mt-4 whitespace-pre-line leading-relaxed text-muted">
                    {s.body}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </Container>
      </Section>

      <CtaBand
        layout="split"
        imagePosition="right"
        image={PHOTOS.chimborazoDescent}
        imageAlt={t(dict, "rider.cta.title")}
        eyebrow={t(dict, "rider.cta.eyebrow")}
        title={t(dict, "rider.cta.title")}
        body={t(dict, "rider.cta.body")}
        primaryCta={{ label: t(dict, "rider.cta.primary"), href: `/${lang}/servicios` }}
        secondaryCta={{
          label: t(dict, "rider.cta.secondary"),
          href: t(dict, "common.contact.whatsappLink"),
        }}
      />
    </>
  );
}
