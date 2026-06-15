import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionary";
import { t, tList, tValue } from "@/lib/i18n/t";
import { getMarketingTenant, getMarketingTenantSlug } from "@/lib/marketing/tenant";
import { listMarketingFaq } from "@/lib/marketing/content";
import { resolveTours } from "@/lib/marketing/resolve";
import { PHOTOS } from "@/lib/marketing/photos";
import { Section } from "@/components/marketing/shell/section";
import { Container } from "@/components/marketing/shell/container";
import { HeroFullwidth } from "@/components/marketing/blocks/hero-fullwidth";
import {
  ContactForm,
  type ContactFormCopy,
} from "@/components/marketing/blocks/contact-form";
import {
  FaqAccordion,
  type FaqAccordionItem,
} from "@/components/marketing/blocks/faq-accordion";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const dict = await getDictionary(lang);
  return {
    title: t(dict, "contact.meta.title"),
    description: t(dict, "contact.meta.description"),
  };
}

export default async function ContactPage({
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

  const formCopy: ContactFormCopy = {
    fields: tValue(dict, "contact.form.fields") ?? {
      name: "",
      email: "",
      phone: "",
      tour: "",
      dates: "",
      datesPlaceholder: "",
      group: "",
      groupPlaceholder: "",
      message: "",
    },
    tourOptions: tValue(dict, "contact.form.tourOptions") ?? {
      placeholder: "",
      other: "",
    },
    tours: tours.map((t) => ({ value: t.slug, label: t.name })),
    submit: t(dict, "contact.form.submit"),
    success: t(dict, "contact.form.success"),
  };

  const faqCms = tenant ? await listMarketingFaq(tenant.id) : [];
  const faqFallback = tList(dict, "contact.faq.items") as unknown as {
    q: string;
    a: string;
  }[];
  const faqItems: FaqAccordionItem[] = faqCms.length
    ? faqCms.map((f) => ({ id: f.id, question: f.question, answer: f.answer }))
    : faqFallback.map((f, i) => ({
        id: `fq-${i}`,
        question: f.q,
        answer: f.a,
      }));

  const infoItems = tList(dict, "contact.info.items") as unknown as {
    label: string;
    value: string;
  }[];

  return (
    <>
      <HeroFullwidth
        image={PHOTOS.andesToAmazon}
        imageAlt={t(dict, "contact.hero.title")}
        eyebrow={t(dict, "contact.hero.eyebrow")}
        title={t(dict, "contact.hero.title")}
        subtitle={t(dict, "contact.hero.subtitle")}
        height="short"
      />

      <Section size="default">
        <Container size="wide">
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="text-xs uppercase tracking-[0.3em] text-primary mb-4">
                {t(dict, "contact.form.title")}
              </p>
              <h2 className="font-display text-4xl md:text-5xl text-text leading-tight">
                {t(dict, "contact.form.title")}
              </h2>
              <p className="mt-4 text-muted">{t(dict, "contact.form.subtitle")}</p>

              <div className="mt-10">
                <ContactForm copy={formCopy} />
              </div>
            </div>

            <aside className="lg:col-span-5">
              <div className="rounded-2xl border border-white/8 bg-card p-8 sticky top-28">
                <h3 className="font-display text-2xl text-text">
                  {t(dict, "contact.info.title")}
                </h3>
                <p className="mt-2 text-sm text-muted leading-relaxed">
                  {t(dict, "contact.info.body")}
                </p>

                <dl className="mt-8 space-y-5">
                  {infoItems.map((item) => (
                    <div key={item.label} className="border-l-2 border-primary/60 pl-4">
                      <dt className="text-[10px] uppercase tracking-widest text-muted">
                        {item.label}
                      </dt>
                      <dd className="mt-1 text-sm text-text">{item.value}</dd>
                    </div>
                  ))}
                </dl>

                <a
                  href={t(dict, "common.contact.whatsappLink")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-8 inline-flex items-center justify-center w-full h-12 rounded-full bg-primary text-white text-sm uppercase tracking-widest font-medium hover:bg-primary-hover transition-colors"
                >
                  {t(dict, "common.cta.whatsapp")}
                </a>
              </div>
            </aside>
          </div>
        </Container>
      </Section>

      <Section tone="surface" size="default">
        <Container size="wide">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs uppercase tracking-[0.3em] text-primary mb-4">
              {t(dict, "contact.faq.eyebrow")}
            </p>
            <h2 className="font-display text-4xl md:text-5xl text-text">
              {t(dict, "contact.faq.title")}
            </h2>
          </div>
          <FaqAccordion items={faqItems} />
        </Container>
      </Section>
    </>
  );
}
