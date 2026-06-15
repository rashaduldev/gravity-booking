import type { Locale } from "./config";

const BCP47: Record<Locale, string> = {
  es: "es-EC",
  en: "en-US",
  fr: "fr-FR",
  de: "de-DE",
};

export function formatPrice(amount: number | string, currency: string, locale: Locale): string {
  const n = typeof amount === "string" ? Number(amount) : amount;
  if (!Number.isFinite(n)) return `${currency} ${amount}`;
  try {
    return new Intl.NumberFormat(BCP47[locale], {
      style: "currency",
      currency,
      maximumFractionDigits: n % 1 === 0 ? 0 : 2,
    }).format(n);
  } catch {
    return `${currency} ${n}`;
  }
}

export function formatDate(
  value: string | number | Date,
  locale: Locale,
  opts: Intl.DateTimeFormatOptions = { year: "numeric", month: "long", day: "numeric" },
): string {
  try {
    return new Intl.DateTimeFormat(BCP47[locale], opts).format(new Date(value));
  } catch {
    return String(value);
  }
}
