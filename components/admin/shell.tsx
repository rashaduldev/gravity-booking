import type { ReactNode } from "react";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";

type Props = {
  tenantName: string;
  user: { name: string; email: string; role: string };
  sidebarDefaultCollapsed: boolean;
  children: ReactNode;
};

/**
 * Two-column admin shell. RSC composition — passes session data as props down
 * to the client islands (Sidebar, MobileNav, UserMenu, Breadcrumbs). No client
 * fetching means no flash of unauthenticated UI.
 */
export function AdminShell({ tenantName, user, sidebarDefaultCollapsed, children }: Props) {
  return (
    <div className="flex min-h-svh bg-neutral-50">
      <Sidebar tenantName={tenantName} defaultCollapsed={sidebarDefaultCollapsed} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar tenantName={tenantName} user={user} />
        <main className="flex-1 overflow-x-hidden">{children}</main>
      </div>
    </div>
  );
}
