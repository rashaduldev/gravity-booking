"use client";
import * as React from "react";
import Link from "next/link";
import type { Route } from "next";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import type { Locale } from "@/lib/i18n/config";
import { LocaleSwitcher } from "./locale-switcher";

export type NavItem = {
  href: string;
  label: string;
};

type NavProps = {
  brand: string;
  items: NavItem[];
  bookLabel: string;
  bookHref: string;
  locale: Locale;
};

export function Nav({ brand, items, bookLabel, bookHref, locale }: NavProps) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = React.useState(false);
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 20);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const [lastPath, setLastPath] = React.useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  function isActive(href: string): boolean {
    if (!pathname) return false;
    if (href === `/${locale}`) return pathname === `/${locale}`;
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-40 transition-all duration-300",
        scrolled
          ? "bg-bg/85 backdrop-blur-md border-b border-white/5"
          : "bg-transparent",
      )}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 md:px-8 h-(--nav-height)">
        <Link href={`/${locale}` as Route} className="font-display text-2xl font-semibold tracking-tight text-text">
          {brand}
        </Link>

        <nav className="hidden md:flex items-center gap-8">
          {items.map((item) => (
            <Link
              key={item.href}
              href={item.href as Route}
              className="gl-underline text-sm tracking-wide text-text/80 hover:text-text transition-colors"
              data-active={isActive(item.href)}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          <LocaleSwitcher current={locale} />
          <a
            href={bookHref}
            className="gl-shine inline-flex items-center justify-center rounded-full bg-primary px-5 h-10 text-sm font-medium text-white hover:bg-primary-hover hover:-translate-y-0.5 transition-all duration-300 shadow-[0_8px_24px_-8px_rgba(229,101,27,0.5)] hover:shadow-[0_14px_32px_-10px_rgba(255,122,43,0.6)]"
          >
            {bookLabel}
          </a>
        </div>

        <button
          type="button"
          aria-label="Toggle menu"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-full border border-white/15 text-text"
        >
          <span aria-hidden="true">{open ? "✕" : "☰"}</span>
        </button>
      </div>

      {open && (
        <div className="md:hidden border-t border-white/10 bg-bg">
          <nav className="flex flex-col px-6 py-4 gap-1">
            {items.map((item) => (
              <Link
                key={item.href}
                href={item.href as Route}
                className={cn(
                  "py-3 text-sm tracking-wide border-b border-white/5",
                  isActive(item.href) ? "text-primary" : "text-text/85",
                )}
              >
                {item.label}
              </Link>
            ))}
            <div className="flex items-center justify-between gap-3 pt-4">
              <LocaleSwitcher current={locale} />
              <a
                href={bookHref}
                className="flex-1 inline-flex items-center justify-center rounded-full bg-primary px-5 h-10 text-sm font-medium text-white"
              >
                {bookLabel}
              </a>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
