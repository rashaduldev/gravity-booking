import "server-only";

const DATE_ONLY_RE = /^\d{4}-\d{2}-\d{2}$/;
const MS_PER_DAY = 86_400_000;

/**
 * Enumerate calendar dates from `from` to `to` inclusive as YYYY-MM-DD strings.
 * Caps the result at `maxDays` to bound work and prevent abuse.
 */
export function enumerateDays(from: string, to: string, maxDays: number): string[] {
  if (!DATE_ONLY_RE.test(from) || !DATE_ONLY_RE.test(to)) {
    throw new Error("Dates must be in YYYY-MM-DD format");
  }
  const start = Date.UTC(+from.slice(0, 4), +from.slice(5, 7) - 1, +from.slice(8, 10));
  const end = Date.UTC(+to.slice(0, 4), +to.slice(5, 7) - 1, +to.slice(8, 10));
  if (Number.isNaN(start) || Number.isNaN(end)) throw new Error("Invalid date");
  if (end < start) throw new Error("`to` must be on or after `from`");
  const spanDays = Math.round((end - start) / MS_PER_DAY) + 1;
  if (spanDays > maxDays) {
    throw new Error(`Range exceeds maximum of ${maxDays} days`);
  }
  const out = new Array<string>(spanDays);
  for (let i = 0; i < spanDays; i++) {
    out[i] = new Date(start + i * MS_PER_DAY).toISOString().slice(0, 10);
  }
  return out;
}

/** Day-of-week (0=Sun..6=Sat) for a calendar date. TZ-independent. */
export function dayOfWeekForDate(dateStr: string): number {
  return new Date(`${dateStr}T00:00:00Z`).getUTCDay();
}

const tzPartsCache = new Map<string, Intl.DateTimeFormat>();
function tzParts(tz: string): Intl.DateTimeFormat {
  let f = tzPartsCache.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    tzPartsCache.set(tz, f);
  }
  return f;
}

function tzOffsetMs(at: Date, tz: string): number {
  const parts = tzParts(tz).formatToParts(at);
  const get = (t: string) => Number(parts.find((p) => p.type === t)!.value);
  const asUtc = Date.UTC(
    get("year"),
    get("month") - 1,
    get("day"),
    get("hour"),
    get("minute"),
    get("second"),
  );
  return asUtc - at.getTime();
}

/**
 * Convert a calendar date in `tz` to the absolute UTC instant at midnight.
 * Two-pass to stay correct across DST transitions.
 */
export function startOfDayInTz(dateStr: string, tz: string): Date {
  const utcGuess = new Date(`${dateStr}T00:00:00Z`).getTime();
  let offset = tzOffsetMs(new Date(utcGuess), tz);
  let candidate = utcGuess - offset;
  // Refine once — handles DST forward/backward jumps where the offset at the
  // guess differs from the offset at the true midnight.
  const refined = tzOffsetMs(new Date(candidate), tz);
  if (refined !== offset) {
    offset = refined;
    candidate = utcGuess - offset;
  }
  return new Date(candidate);
}

export function endOfDayInTz(dateStr: string, tz: string): Date {
  return new Date(startOfDayInTz(dateStr, tz).getTime() + MS_PER_DAY);
}

const dateOnlyCache = new Map<string, Intl.DateTimeFormat>();
function dateOnlyFmt(tz: string): Intl.DateTimeFormat {
  let f = dateOnlyCache.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-CA", {
      timeZone: tz,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    dateOnlyCache.set(tz, f);
  }
  return f;
}

/** Format a UTC instant as YYYY-MM-DD in the given IANA timezone. */
export function formatDateInTz(at: Date, tz: string): string {
  return dateOnlyFmt(tz).format(at);
}
