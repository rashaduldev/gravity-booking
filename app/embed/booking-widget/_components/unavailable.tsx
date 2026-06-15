import { CalendarClock, RefreshCcw } from "lucide-react";

type UnavailableProps = {
  /** Short reason shown to the user. Don't leak internals — generic wording is fine. */
  title?: string;
  description?: string;
};

/**
 * Friendly fallback for when the booking widget cannot reach its data source
 * (DB down, tenant unseeded, transient outage). Keeps the embed-host page
 * usable instead of surfacing a Next.js error overlay.
 */
export function BookingWidgetUnavailable({
  title = "Booking is temporarily unavailable",
  description = "We're having trouble loading available times right now. Please try again in a moment, or contact us if it keeps happening.",
}: UnavailableProps) {
  return (
    <div className="mx-auto flex min-h-[480px] max-w-md flex-col items-center justify-center px-6 py-12 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-neutral-100 text-neutral-500">
        <CalendarClock className="h-6 w-6" aria-hidden />
      </span>
      <h1 className="mt-5 text-xl font-semibold text-neutral-900">{title}</h1>
      <p className="mt-3 text-sm leading-relaxed text-neutral-600">{description}</p>
      <a
        href=""
        className="mt-7 inline-flex items-center gap-2 rounded-md border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-900 shadow-sm transition-colors hover:bg-neutral-50"
      >
        <RefreshCcw className="h-3.5 w-3.5" aria-hidden />
        Try again
      </a>
    </div>
  );
}
