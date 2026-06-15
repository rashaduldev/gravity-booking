"use client";

import type { Route } from "next";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ADMIN_NAV, isNavActive } from "./nav-config";
import { cn } from "@/lib/utils";

type Props = {
  /** When true, hides labels and centres icons (desktop collapsed state). */
  collapsed?: boolean;
  /** Called after a nav click — used by the mobile drawer to auto-close. */
  onNavigate?: () => void;
};

export function SidebarNav({ collapsed = false, onNavigate }: Props) {
  const pathname = usePathname();

  return (
    <nav aria-label="Admin navigation" className="flex flex-col gap-1 px-2">
      {ADMIN_NAV.map((item) => {
        const active = isNavActive(item, pathname);
        return (
          <Link
            key={item.href}
            href={item.href as Route}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            title={collapsed ? item.label : undefined}
            className={cn(
              "group flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400",
              active
                ? "bg-neutral-900 text-white"
                : "text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900",
              collapsed && "justify-center px-0",
            )}
          >
            <item.Icon className="size-4 shrink-0" aria-hidden />
            {!collapsed && <span className="truncate">{item.label}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
