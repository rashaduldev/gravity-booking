import { DEFAULT_LOCALE, LOCALES, isLocale, type Locale } from "./config";

/**
 * Parse an Accept-Language header and return the best supported locale.
 * Falls back to DEFAULT_LOCALE when nothing matches.
 */
export function parseAcceptLanguage(header: string | null): Locale {
  if (!header) return DEFAULT_LOCALE;
  const parts = header
    .split(",")
    .map((entry) => {
      const [tag, ...params] = entry.trim().split(";");
      const q = params
        .map((p) => p.trim())
        .find((p) => p.startsWith("q="));
      const quality = q ? Number(q.slice(2)) : 1;
      return { tag: (tag ?? "").toLowerCase(), q: Number.isFinite(quality) ? quality : 0 };
    })
    .filter((p) => p.tag.length > 0)
    .sort((a, b) => b.q - a.q);

  for (const { tag } of parts) {
    const primary = tag.split("-")[0];
    if (isLocale(primary)) return primary;
  }
  return DEFAULT_LOCALE;
}

export function pickLocaleFromCookie(value: string | undefined | null): Locale | null {
  if (value && isLocale(value)) return value;
  return null;
}

export function hasLocalePrefix(pathname: string): Locale | null {
  for (const locale of LOCALES) {
    if (pathname === `/${locale}` || pathname.startsWith(`/${locale}/`)) return locale;
  }
  return null;
}
