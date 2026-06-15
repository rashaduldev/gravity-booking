import "server-only";
import { redirect } from "next/navigation";
import { adminRoleEnum } from "@/lib/db/schema";
import { getSession, type SessionContext } from "./session";

type AdminRole = (typeof adminRoleEnum.enumValues)[number];

/**
 * Server Component / Server Action guard. Redirects to /admin/login on a
 * missing or invalid session. Optionally enforces a minimum role.
 *
 * Always call at the top of any protected RSC, layout, or server action — it
 * is request-cached so multiple calls in one render hit the DB only once.
 */
export async function requireAdmin(opts: { role?: AdminRole } = {}): Promise<SessionContext> {
  const session = await getSession();
  if (!session) redirect("/admin/login");

  if (opts.role && !hasMinimumRole(session.user.role, opts.role)) {
    redirect("/admin"); // Logged in but lacks role; bounce to dashboard.
  }

  return session;
}

/** Role hierarchy: owner > manager > staff. */
const ROLE_RANK: Record<AdminRole, number> = { staff: 1, manager: 2, owner: 3 };

export function hasMinimumRole(actual: AdminRole, required: AdminRole): boolean {
  return ROLE_RANK[actual] >= ROLE_RANK[required];
}
