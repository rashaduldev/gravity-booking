/**
 * Dev-only hint card surfacing the seed credentials that `npm run db:seed`
 * provisions. Server component — rendered conditionally by the login page,
 * never reaches the client in production builds.
 */
export function DevCredentialsHint({
  tenantSlug,
  email,
  password,
}: {
  tenantSlug: string;
  email: string;
  password: string;
}) {
  return (
    <aside
      aria-label="Development credentials"
      className="rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
    >
      <p className="mb-2 font-semibold uppercase tracking-wide text-xs text-amber-800">
        Dev credentials
      </p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 font-mono text-xs">
        <dt className="text-amber-700">Workspace</dt>
        <dd>{tenantSlug}</dd>
        <dt className="text-amber-700">Email</dt>
        <dd>{email}</dd>
        <dt className="text-amber-700">Password</dt>
        <dd>{password}</dd>
      </dl>
      <p className="mt-3 text-xs text-amber-800">
        Sign in with these to enter <strong>demo mode</strong> — works even
        without Postgres. Run{" "}
        <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
          npm run db:seed
        </code>{" "}
        once you have a database to switch to real data. Hidden in production.
      </p>
    </aside>
  );
}
