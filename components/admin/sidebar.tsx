"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronsLeft, ChevronsRight, Hexagon } from "lucide-react";
import { SidebarNav } from "./sidebar-nav";
import { cn } from "@/lib/utils";

const COOKIE_NAME = "gl_sidebar";
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

type Props = {
  tenantName: string;
  defaultCollapsed: boolean;
};

/**
 * Desktop sidebar. Hidden below `lg` (mobile-nav takes over).
 *
 * The collapse state is persisted via the `gl_sidebar` cookie so SSR can render
 * the correct width on first paint — no layout shift on reload. The initial
 * value is read in the (authed) layout and passed down.
 */
export function Sidebar({ tenantName, defaultCollapsed }: Props) {
  const [collapsed, setCollapsed] = useState(defaultCollapsed);

  function toggle() {
    setCollapsed((prev) => {
      const next = !prev;
      document.cookie =
        `${COOKIE_NAME}=${next ? "collapsed" : "expanded"}` +
        `; path=/; max-age=${ONE_YEAR_SECONDS}; samesite=lax`;
      return next;
    });
  }

  return (
    <aside
      data-collapsed={collapsed}
      className={cn(
        "hidden lg:flex h-svh sticky top-0 shrink-0 flex-col border-r border-neutral-200 bg-white",
        "transition-[width] duration-200 ease-out",
        collapsed ? "w-16" : "w-64",
      )}
    >
      <div
        className={cn(
          "flex h-14 items-center gap-2 border-b border-neutral-200 px-3",
          collapsed && "justify-center px-0",
        )}
      >
        <Link
          href="/admin"
          className="flex items-center gap-2 truncate text-sm font-semibold text-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 rounded-sm"
        >
          <Hexagon className="size-5 shrink-0 text-neutral-900" aria-hidden />
          {!collapsed && <span className="truncate">{tenantName}</span>}
        </Link>
      </div>

      <div className="flex-1 overflow-y-auto py-3">
        <SidebarNav collapsed={collapsed} />
      </div>

      <div className="border-t border-neutral-200 p-2">
        <button
          type="button"
          onClick={toggle}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!collapsed}
          className={cn(
            "flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-neutral-600",
            "hover:bg-neutral-100 hover:text-neutral-900",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400",
            collapsed && "justify-center px-0",
          )}
        >
          {collapsed ? (
            <ChevronsRight className="size-4" aria-hidden />
          ) : (
            <>
              <ChevronsLeft className="size-4" aria-hidden />
              <span>Collapse</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
}
