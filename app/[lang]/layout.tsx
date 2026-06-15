import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LOCALES, isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionary";
import { t } from "@/lib/i18n/t";
import { SiteHeader } from "@/components/marketing/shell/site-header";
import { SiteFooter } from "@/components/marketing/shell/site-footer";
import { WhatsappFab } from "@/components/marketing/shell/whatsapp-fab";
import { getMarketingTenantSlug } from "@/lib/marketing/tenant";
import { bookingWidgetUrl } from "@/lib/marketing/booking-link";

export const dynamicParams = false;

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

type Props = {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
};

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const dict = await getDictionary(lang);
  return {
    title: { default: t(dict, "home.meta.title"), template: `%s · ${t(dict, "common.brand.name")}` },
    description: t(dict, "home.meta.description"),
  };
}

export default async function LangLayout({ children, params }: Props) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const locale: Locale = lang;
  const dictionary = await getDictionary(locale);
  const tenantSlug = getMarketingTenantSlug();
  const bookHref = bookingWidgetUrl({ tenantSlug, lang: locale });

  return (
    <div lang={locale} className="flex min-h-screen flex-col bg-bg text-text">
      <SiteHeader locale={locale} dictionary={dictionary} bookHref={bookHref} />
      <main className="flex-1">{children}</main>
      <SiteFooter locale={locale} dictionary={dictionary} />
      <WhatsappFab
        href={t(dictionary, "common.contact.whatsappLink")}
        label={t(dictionary, "common.cta.whatsapp")}
      />
    </div>
  );
}
