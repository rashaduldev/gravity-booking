import Link from "next/link";
import type { Route } from "next";
import type { Dictionary } from "@/lib/i18n/dictionary";
import type { Locale } from "@/lib/i18n/config";
import { t, tList } from "@/lib/i18n/t";
import { Container } from "./container";

type SiteFooterProps = {
  locale: Locale;
  dictionary: Dictionary;
};

export function SiteFooter({ locale, dictionary }: SiteFooterProps) {
  const navLinks = [
    { href: `/${locale}/servicios`, label: t(dictionary, "common.nav.tours") },
    { href: `/${locale}/rider-profile`, label: t(dictionary, "common.nav.riderProfile") },
    { href: `/${locale}/calendario`, label: t(dictionary, "common.nav.calendar") },
    { href: `/${locale}/nosotros`, label: t(dictionary, "common.nav.about") },
    { href: `/${locale}/galeria`, label: t(dictionary, "common.nav.gallery") },
    { href: `/${locale}/blog`, label: t(dictionary, "common.nav.blog") },
    { href: `/${locale}/contacto`, label: t(dictionary, "common.nav.contact") },
  ];

  const topTours = (tList(dictionary, "tours.items") as never[]).length
    ? [
        { slug: "highline-traverse", key: "highline-traverse" },
        { slug: "northern-flowlines", key: "northern-flowlines" },
        { slug: "central-icons", key: "central-icons" },
        { slug: "custom-departures", key: "custom-departures" },
      ]
    : [];

  const year = new Date().getFullYear();

  return (
    <footer className="bg-[#070708] border-t border-white/5 pt-20 pb-10 text-text">
      <Container size="wide">
        <div className="grid gap-12 md:grid-cols-4">
          <div className="md:col-span-1">
            <p className="font-display text-2xl">{t(dictionary, "common.brand.name")}</p>
            <p className="mt-4 text-sm text-muted leading-relaxed max-w-xs">
              {t(dictionary, "common.footer.tagline")}
            </p>
            <p className="mt-6 text-xs uppercase tracking-widest text-muted">
              {t(dictionary, "common.footer.location")}
            </p>
          </div>

          <div>
            <h4 className="text-xs uppercase tracking-widest text-muted mb-4">
              {t(dictionary, "common.footer.quickLinks")}
            </h4>
            <ul className="space-y-2">
              {navLinks.map((l) => (
                <li key={l.href}>
                  <Link href={l.href as Route} className="text-sm text-text/80 hover:text-primary transition-colors">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-xs uppercase tracking-widest text-muted mb-4">
              {t(dictionary, "common.footer.topTours")}
            </h4>
            <ul className="space-y-2">
              {topTours.map((tour) => (
                <li key={tour.slug}>
                  <Link
                    href={`/${locale}/servicios/${tour.slug}` as Route}
                    className="text-sm text-text/80 hover:text-primary transition-colors"
                  >
                    {t(dictionary, `tours.items.${tour.key}.name`)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-xs uppercase tracking-widest text-muted mb-4">
              {t(dictionary, "common.footer.contact")}
            </h4>
            <ul className="space-y-2 text-sm">
              <li>
                <a
                  href={t(dictionary, "common.contact.whatsappLink")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-text/80 hover:text-primary transition-colors"
                >
                  {t(dictionary, "common.contact.whatsappNumber")}
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${t(dictionary, "common.contact.email")}`}
                  className="text-text/80 hover:text-primary transition-colors"
                >
                  {t(dictionary, "common.contact.email")}
                </a>
              </li>
              <li className="text-muted text-xs pt-2">
                {t(dictionary, "common.contact.responseHint")}
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-16 pt-8 border-t border-white/5 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <p className="text-xs text-muted">
            © {year} {t(dictionary, "common.brand.name")}. {t(dictionary, "common.footer.rights")}
          </p>
        </div>
      </Container>
    </footer>
  );
}
