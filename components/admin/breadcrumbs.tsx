"use client";

import { Fragment } from "react";
import type { Route } from "next";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { ADMIN_NAV } from "./nav-config";
import { cn } from "@/lib/utils";

/**
 * Pathname-derived breadcrumbs. The first crumb is always "Admin". Each
 * subsequent segment is matched against the nav config; segments not in the
 * config (e.g. an entity id) fall back to a truncated raw segment.
 */
export function Breadcrumbs({ className }: { className?: string }) {
  const pathname = usePathname();
  const segments = pathname.split("/").filter(Boolean); // ["admin", "bookings", "abc"]

  if (segments[0] !== "admin") return null;

  type Crumb = { href: string; label: string };
  const crumbs: Crumb[] = [{ href: "/admin", label: "Admin" }];

  let acc = "";
  for (let i = 0; i < segments.length; i++) {
    acc += `/${segments[i]}`;
    if (i === 0) continue; // /admin handled above

    const match = ADMIN_NAV.find((n) => n.href === acc);
    crumbs.push({
      href: acc,
      label: match?.label ?? prettify(segments[i]!),
    });
  }

  return (
    <nav aria-label="Breadcrumb" className={cn("min-w-0 flex-1", className)}>
      <ol className="flex items-center gap-1.5 overflow-hidden text-sm">
        {crumbs.map((crumb, i) => {
          const isLast = i === crumbs.length - 1;
          return (
            <Fragment key={crumb.href}>
              {i > 0 && (
                <ChevronRight
                  className="size-3.5 shrink-0 text-neutral-400"
                  aria-hidden
                />
              )}
              {isLast ? (
                <span
                  aria-current="page"
                  className="truncate font-medium text-neutral-900"
                >
                  {crumb.label}
                </span>
              ) : (
                <Link
                  href={crumb.href as Route}
                  className="truncate text-neutral-500 hover:text-neutral-900 focus-visible:outline-none focus-visible:underline"
                >
                  {crumb.label}
                </Link>
              )}
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
}

function prettify(segment: string): string {
  // Truncate opaque IDs so the breadcrumb stays readable.
  if (segment.length > 12) return `${segment.slice(0, 6)}…`;
  return segment
    .split("-")
    .map((w) => (w[0]?.toUpperCase() ?? "") + w.slice(1))
    .join(" ");
}
