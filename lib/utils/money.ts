/**
 * Money is stored in Postgres as numeric(12,2) and returned as a string by
 * postgres-js to preserve precision. Always pass strings or whole-cent BigInts
 * through arithmetic; never convert to JS number for math.
 */

export function formatMoney(amount: string | number, currency = "USD", locale = "en-US"): string {
  const value = typeof amount === "string" ? Number(amount) : amount;
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
  }).format(value);
}

/** Parse a user-entered money string into the canonical `"123.45"` form. */
export function parseMoney(input: string): string {
  const cleaned = input.replace(/[^0-9.\-]/g, "");
  const n = Number(cleaned);
  if (!Number.isFinite(n)) throw new Error(`Invalid money value: ${input}`);
  return n.toFixed(2);
}
