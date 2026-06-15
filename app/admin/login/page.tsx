import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { LoginForm } from "./_components/login-form";
import { DevCredentialsHint } from "./_components/dev-credentials-hint";

type Search = { tenant?: string; next?: string };

export const metadata = {
  title: "Sign in · Gravity Lines",
};

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const session = await getSession();
  if (session) redirect("/admin");

  const { tenant } = await searchParams;

  // Dev-only hint rendered server-side. Reads SEED_* from process.env so the
  // values stay in lockstep with whatever the seed script will provision.
  // Returns null in production — credentials never reach the client there.
  const devHint =
    process.env.NODE_ENV !== "production" ? (
      <DevCredentialsHint
        tenantSlug={process.env.SEED_TENANT_SLUG ?? "acme"}
        email={process.env.SEED_ADMIN_EMAIL ?? "admin@example.com"}
        password={process.env.SEED_ADMIN_PASSWORD ?? "admin12345"}
      />
    ) : null;

  return (
    <main className="grid min-h-svh place-items-center bg-neutral-50 p-6">
      <div className="flex w-full max-w-md flex-col gap-4">
        <LoginForm
          defaultTenantSlug={tenant ?? process.env.SEED_TENANT_SLUG ?? ""}
        />
        {devHint}
      </div>
    </main>
  );
}
