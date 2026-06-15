"use client";
import * as React from "react";
import { useRouter, usePathname } from "next/navigation";
import type { Route } from "next";
import { LOCALES, LOCALE_LABELS, LOCALE_SHORT, LOCALE_COOKIE, type Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

type LocaleSwitcherProps = {
  current: Locale;
};

function swapLocaleInPathname(pathname: string, target: Locale): string {
  // pathname is guaranteed to start with /<locale>(/...)
  const segments = pathname.split("/");
  if (segments.length >= 2 && (LOCALES as readonly string[]).includes(segments[1] ?? "")) {
    segments[1] = target;
    return segments.join("/") || "/";
  }
  return `/${target}${pathname === "/" ? "" : pathname}`;
}

function persistLocaleCookie(locale: Locale): void {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
}

export function LocaleSwitcher({ current }: LocaleSwitcherProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    function onDown(e: MouseEvent) {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  function pickLocale(target: Locale) {
    persistLocaleCookie(target);
    const nextPath = swapLocaleInPathname(pathname || `/${current}`, target);
    setOpen(false);
    router.push(nextPath as Route);
    router.refresh();
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium uppercase tracking-wider text-text/80 hover:text-text hover:border-white/30 transition-colors"
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span aria-hidden="true">🌐</span>
        <span>{LOCALE_SHORT[current]}</span>
      </button>
      {open && (
        <ul
          role="listbox"
          className="absolute right-0 mt-2 min-w-35 rounded-xl border border-white/10 bg-card shadow-xl py-1 z-50"
        >
          {LOCALES.map((l) => (
            <li key={l}>
              <button
                type="button"
                role="option"
                aria-selected={l === current}
                onClick={() => pickLocale(l)}
                className={cn(
                  "block w-full text-left px-4 py-2 text-sm hover:bg-white/5 transition-colors",
                  l === current ? "text-primary" : "text-text",
                )}
              >
                <span className="font-medium">{LOCALE_LABELS[l]}</span>
                <span className="ml-2 text-xs text-muted uppercase tracking-wider">{LOCALE_SHORT[l]}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
