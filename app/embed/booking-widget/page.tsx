import { notFound } from "next/navigation";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db/client";
import { policies } from "@/lib/db/schema";
import { resolveTenantBySlug } from "@/lib/tenancy/resolve";
import { slugSchema } from "@/lib/validation/shared";
import { BookingWidget, type PolicySummary } from "./_components/widget";
import { BookingWidgetUnavailable } from "./_components/unavailable";

export const dynamic = "force-dynamic";

const searchParamsSchema = z.object({
  tenantSlug: slugSchema,
  resourceId: z.string().min(1).max(64).optional(),
});

type SearchParams = Record<string, string | string[] | undefined>;
type PageProps = { searchParams: Promise<SearchParams> };

export const metadata = {
  title: "Book now",
  // Allow embedding by anyone — proxy applies frame-ancestors *.
  robots: { index: false, follow: false },
};

function pickString(value: string | string[] | undefined): string | undefined {
  return typeof value === "string" ? value : undefined;
}

export default async function BookingWidgetPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const parsed = searchParamsSchema.safeParse({
    tenantSlug: pickString(params.tenantSlug),
    resourceId: pickString(params.resourceId),
  });
  if (!parsed.success) notFound();

  // Tenant lookup — DB down should not crash the page.
  let tenant: Awaited<ReturnType<typeof resolveTenantBySlug>> = null;
  try {
    tenant = await resolveTenantBySlug(parsed.data.tenantSlug);
  } catch (err) {
    console.warn(
      `[booking-widget] Tenant resolution failed for "${parsed.data.tenantSlug}"; rendering unavailable state. ` +
        (err instanceof Error ? err.message : String(err)),
    );
    return <BookingWidgetUnavailable />;
  }
  if (!tenant) notFound();

  // Policies lookup — same tolerance.
  let activePolicies: PolicySummary[] = [];
  try {
    activePolicies = await db
      .select({
        id: policies.id,
        kind: policies.kind,
        version: policies.version,
        title: policies.title,
        bodyMarkdown: policies.bodyMarkdown,
      })
      .from(policies)
      .where(and(eq(policies.tenantId, tenant.id), eq(policies.isActive, true)))
      .orderBy(desc(policies.version));
  } catch (err) {
    console.warn(
      `[booking-widget] Policy fetch failed for tenant ${tenant.id}; rendering unavailable state. ` +
        (err instanceof Error ? err.message : String(err)),
    );
    return <BookingWidgetUnavailable />;
  }

  // Dedupe to one version per kind (latest wins via DESC ordering).
  const policyByKind = new Map<string, PolicySummary>();
  for (const p of activePolicies) {
    if (!policyByKind.has(p.kind)) policyByKind.set(p.kind, p);
  }

  return (
    <BookingWidget
      tenantSlug={tenant.slug}
      tenantName={tenant.name}
      tenantTimezone={tenant.timezone}
      currency={tenant.currency}
      resourceId={parsed.data.resourceId}
      policies={Array.from(policyByKind.values())}
    />
  );
}
