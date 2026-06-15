import type { Dictionary } from "@/lib/i18n/dictionary";
import type { Locale } from "@/lib/i18n/config";
import { t } from "@/lib/i18n/t";
import { Nav, type NavItem } from "./nav";

type SiteHeaderProps = {
  locale: Locale;
  dictionary: Dictionary;
  bookHref: string;
};

export function SiteHeader({ locale, dictionary, bookHref }: SiteHeaderProps) {
  const items: NavItem[] = [
    { href: `/${locale}/servicios`, label: t(dictionary, "common.nav.tours") },
    { href: `/${locale}/rider-profile`, label: t(dictionary, "common.nav.riderProfile") },
    { href: `/${locale}/calendario`, label: t(dictionary, "common.nav.calendar") },
    { href: `/${locale}/nosotros`, label: t(dictionary, "common.nav.about") },
    { href: `/${locale}/galeria`, label: t(dictionary, "common.nav.gallery") },
    { href: `/${locale}/contacto`, label: t(dictionary, "common.nav.contact") },
  ];

  return (
    <Nav
      brand={t(dictionary, "common.brand.name")}
      items={items}
      bookLabel={t(dictionary, "common.cta.book")}
      bookHref={bookHref}
      locale={locale}
    />
  );
}
