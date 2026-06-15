import { NextRequest, NextResponse } from "next/server";
import { resolveAvailabilityForRange } from "@/lib/booking/availability";
import { isOriginAllowed, tenantCorsHeaders } from "@/lib/tenancy/cors";
import { resolveTenantBySlug } from "@/lib/tenancy/resolve";
import { publicAvailabilityQuerySchema } from "@/lib/validation/availability";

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

  const parsed = publicAvailabilityQuerySchema.safeParse({
    tenantSlug: url.searchParams.get("tenantSlug") ?? undefined,
    from: url.searchParams.get("from") ?? undefined,
    to: url.searchParams.get("to") ?? undefined,
    resourceId: url.searchParams.get("resourceId") ?? undefined,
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
      `[api/public/availability] Tenant resolution failed for "${parsed.data.tenantSlug}". ` +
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

  // Strict tenant-aware origin allowlist — proxy applies a permissive envelope;
  // this is the authoritative check now that the tenant has been resolved.
  if (origin && !isOriginAllowed(tenant, origin)) {
    return NextResponse.json({ error: "Origin not allowed" }, { status: 403 });
  }

  try {
    const resources = await resolveAvailabilityForRange(
      tenant.id,
      tenant.timezone,
      tenant.currency,
      parsed.data.from,
      parsed.data.to,
      parsed.data.resourceId ? { resourceId: parsed.data.resourceId } : {},
    );

    const res = NextResponse.json({
      tenant: {
        slug: tenant.slug,
        timezone: tenant.timezone,
        currency: tenant.currency,
      },
      range: { from: parsed.data.from, to: parsed.data.to },
      resources,
    });
    res.headers.set("Cache-Control", "public, max-age=30");
    return attachCors(res, origin);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to resolve availability";
    return attachCors(NextResponse.json({ error: message }, { status: 400 }), origin);
  }
}

export async function OPTIONS(req: NextRequest) {
  return attachCors(new NextResponse(null, { status: 204 }), req.headers.get("origin"));
}
