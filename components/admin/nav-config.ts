import {
  CalendarRange,
  LayoutDashboard,
  NotebookText,
  Settings,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

export type NavMatch = "exact" | "prefix";

export type NavItem = {
  href: string;
  label: string;
  description: string;
  Icon: LucideIcon;
  match: NavMatch;
};

/**
 * Single source of truth for admin navigation. The sidebar, mobile drawer, and
 * breadcrumb resolver all read from this list — add a route here and the chrome
 * picks it up everywhere.
 */
export const ADMIN_NAV: ReadonlyArray<NavItem> = [
  {
    href: "/admin",
    label: "Dashboard",
    description: "Overview & KPIs",
    Icon: LayoutDashboard,
    match: "exact",
  },
  {
    href: "/admin/bookings",
    label: "Bookings",
    description: "Reservations & guests",
    Icon: NotebookText,
    match: "prefix",
  },
  {
    href: "/admin/availability",
    label: "Availability",
    description: "Calendar & blackout dates",
    Icon: CalendarRange,
    match: "prefix",
  },
  {
    href: "/admin/marketing",
    label: "Marketing",
    description: "Testimonials, team & FAQ",
    Icon: Sparkles,
    match: "prefix",
  },
  {
    href: "/admin/settings",
    label: "Settings",
    description: "Policies & tenant config",
    Icon: Settings,
    match: "prefix",
  },
];

export function isNavActive(item: NavItem, pathname: string): boolean {
  if (item.match === "exact") return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

/** Lookup the active nav item for breadcrumb labelling, etc. */
export function findActiveNav(pathname: string): NavItem | undefined {
  // Prefer the longest-prefix match so /admin/bookings/123 picks "Bookings", not "Dashboard".
  return [...ADMIN_NAV]
    .sort((a, b) => b.href.length - a.href.length)
    .find((item) => isNavActive(item, pathname));
}
