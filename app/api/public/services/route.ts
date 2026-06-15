import { NextRequest, NextResponse } from "next/server";
import { listMarketingServices } from "@/lib/marketing/services";
import { isOriginAllowed, tenantCorsHeaders } from "@/lib/tenancy/cors";
import { resolveTenantBySlug } from "@/lib/tenancy/resolve";
import { publicServicesQuerySchema } from "@/lib/validation/services";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function attachCors(res: NextResponse, origin: string | null): NextResponse {
  if (!origin) return res;
  for (const [k, v] of Object.entries(tenantCorsHeaders(origin))) res.headers.set(k, v);
  return res;
}

export async function GET(req: NextRequest) {
  const origin = req.headers.get("origin");
  const url = new URL(req.url);

  const parsed = publicServicesQuerySchema.safeParse({
    tenantSlug: url.searchParams.get("tenantSlug") ?? undefined,
    limit: url.searchParams.get("limit") ?? undefined,
  });
  if (!parsed.success) {
    return attachCors(
      NextResponse.json(
        { error: "Invalid query", issues: parsed.error.issues },
        { status: 400 },
      ),
      origin,
    );
  }

  let tenant: Awaited<ReturnType<typeof resolveTenantBySlug>> = null;
  try {
    tenant = await resolveTenantBySlug(parsed.data.tenantSlug);
  } catch (err) {
    console.warn(
      `[api/public/services] Tenant resolution failed for "${parsed.data.tenantSlug}". ` +
        (err instanceof Error ? err.message : String(err)),
    );
    return attachCors(
      NextResponse.json({ error: "Service temporarily unavailable" }, { status: 503 }),
      origin,
    );
  }
  if (!tenant) {
    return attachCors(
      NextResponse.json({ error: "Tenant not found" }, { status: 404 }),
      origin,
    );
  }

  // Same authoritative tenant-scoped origin check used by /availability.
  if (origin && !isOriginAllowed(tenant, origin)) {
    return NextResponse.json({ error: "Origin not allowed" }, { status: 403 });
  }

  const services = await listMarketingServices(
    tenant.id,
    tenant.slug,
    tenant.currency,
    parsed.data.limit ? { limit: parsed.data.limit } : {},
  );

  const res = NextResponse.json({
    tenant: {
      slug: tenant.slug,
      name: tenant.name,
      currency: tenant.currency,
      timezone: tenant.timezone,
    },
    services,
  });
  res.headers.set("Cache-Control", "public, max-age=60");
  return attachCors(res, origin);
}

export async function OPTIONS(req: NextRequest) {
  return attachCors(new NextResponse(null, { status: 204 }), req.headers.get("origin"));
}
