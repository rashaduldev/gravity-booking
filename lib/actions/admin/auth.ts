"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { adminUsers, tenants } from "@/lib/db/schema";
import { createSession, destroySession, setSessionCookie } from "@/lib/auth/session";
import {
  demoCredentialsMatch,
  isDemoModeAllowed,
  mintDemoCookie,
} from "@/lib/auth/demo-mode";
import { dummyVerifyHash, verifyPassword } from "@/lib/security/auth";
import { adminLoginSchema } from "@/lib/validation/admin";

export type LoginActionState = {
  ok: boolean;
  fieldErrors?: Partial<Record<"tenantSlug" | "email" | "password", string>>;
  formError?: string;
};

export async function loginAction(
  _prev: LoginActionState,
  formData: FormData,
): Promise<LoginActionState> {
  const parsed = adminLoginSchema.safeParse({
    tenantSlug: formData.get("tenantSlug"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    const fieldErrors: LoginActionState["fieldErrors"] = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (
        (key === "tenantSlug" || key === "email" || key === "password") &&
        !fieldErrors[key]
      ) {
        fieldErrors[key] = issue.message;
      }
    }
    return { ok: false, fieldErrors };
  }

  const { tenantSlug, email, password } = parsed.data;

  let row: { user: typeof adminUsers.$inferSelect; tenant: typeof tenants.$inferSelect } | undefined;
  let dbAvailable = true;
  try {
    const rows = await db
      .select({ user: adminUsers, tenant: tenants })
      .from(adminUsers)
      .innerJoin(tenants, eq(adminUsers.tenantId, tenants.id))
      .where(
        and(
          eq(tenants.slug, tenantSlug),
          eq(adminUsers.email, email),
          isNull(adminUsers.deletedAt),
          isNull(tenants.deletedAt),
          eq(tenants.isActive, true),
        ),
      )
      .limit(1);
    row = rows[0];
  } catch (err) {
    console.error("[loginAction] database unavailable", err);
    dbAvailable = false;
  }

  // Dev-only demo fallback: if the DB is down (or the user just isn't seeded
  // yet) AND the supplied credentials match SEED_*, sign in via a stateless
  // signed cookie. Gated to non-production by isDemoModeAllowed().
  if (!row && isDemoModeAllowed() && demoCredentialsMatch(tenantSlug, email, password)) {
    const { cookieValue, expiresAt } = mintDemoCookie();
    try {
      await setSessionCookie(cookieValue, expiresAt);
    } catch (err) {
      return { ok: false, formError: serviceUnavailableMessage(err) };
    }
    redirect("/admin");
  }

  if (!dbAvailable) {
    return {
      ok: false,
      formError:
        "Sign-in is temporarily unavailable. Tip: use the dev credentials shown below to enter demo mode.",
    };
  }

  // Equalise timing between "user not found" and "wrong password" to prevent
  // tenant/email enumeration via response-time analysis.
  let valid = false;
  if (row) {
    valid = await verifyPassword(row.user.passwordHash, password);
  } else {
    await verifyPassword(await dummyVerifyHash(), password);
  }

  if (!row || !valid) {
    return { ok: false, formError: "Invalid credentials." };
  }

  try {
    await db
      .update(adminUsers)
      .set({ lastLoginAt: new Date(), updatedAt: new Date() })
      .where(eq(adminUsers.id, row.user.id));

    const hdrs = await headers();
    const ip =
      hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() ??
      hdrs.get("x-real-ip") ??
      undefined;
    const userAgent = hdrs.get("user-agent") ?? undefined;

    const { cookieValue, expiresAt } = await createSession(row.user.id, row.tenant.id, {
      ip,
      userAgent,
    });
    await setSessionCookie(cookieValue, expiresAt);
  } catch (err) {
    // `redirect()` throws a Next.js navigation sentinel that MUST propagate;
    // we only swallow real failures here.
    if (isNextRedirect(err)) throw err;
    return { ok: false, formError: serviceUnavailableMessage(err) };
  }

  redirect("/admin");
}

function isNextRedirect(err: unknown): boolean {
  return (
    err instanceof Error &&
    "digest" in err &&
    typeof (err as { digest?: unknown }).digest === "string" &&
    (err as { digest: string }).digest.startsWith("NEXT_REDIRECT")
  );
}

/**
 * Translate an infrastructure error (DB down, network blip) into a safe,
 * non-leaky user message. In development we surface the underlying reason so
 * the dev knows to start Postgres; in production we stay vague.
 */
function serviceUnavailableMessage(err: unknown): string {
  console.error("[loginAction] infrastructure failure", err);
  if (process.env.NODE_ENV === "production") {
    return "Sign-in is temporarily unavailable. Please try again shortly.";
  }
  const detail = err instanceof Error ? err.message : String(err);
  return `Sign-in is temporarily unavailable (dev): ${detail}`;
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/admin/login");
}
