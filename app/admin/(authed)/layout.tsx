import { cookies } from "next/headers";
import { requireAdmin } from "@/lib/auth/guard";
import { AdminShell } from "@/components/admin/shell";

export default async function AuthedAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Guard + session resolve. requireAdmin() is request-cached so any nested
  // RSC that calls requireAdmin() / getSession() shares this single DB lookup.
  const { user, tenant } = await requireAdmin();

  // Read sidebar persistence cookie SSR-side so the desktop sidebar renders at
  // the right width on first paint — no layout shift on reload.
  const cookieStore = await cookies();
  const sidebarDefaultCollapsed = cookieStore.get("gl_sidebar")?.value === "collapsed";

  return (
    <AdminShell
      tenantName={tenant.name}
      user={{ name: user.name, email: user.email, role: user.role }}
      sidebarDefaultCollapsed={sidebarDefaultCollapsed}
    >
      {children}
    </AdminShell>
  );
}
