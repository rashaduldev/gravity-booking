import { NextRequest, NextResponse } from "next/server";
import { createBookingFlow } from "@/lib/booking/create";
import { BookingError, isBookingError } from "@/lib/booking/errors";
import { sendBookingConfirmationEmail } from "@/lib/email/purelemail";
import { isOriginAllowed, tenantCorsHeaders } from "@/lib/tenancy/cors";
import { resolveTenantBySlug } from "@/lib/tenancy/resolve";
import { createBookingSchema } from "@/lib/validation/booking";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function attachCors(res: NextResponse, origin: string | null): NextResponse {
  if (!origin) return res;
  for (const [k, v] of Object.entries(tenantCorsHeaders(origin))) res.headers.set(k, v);
  return res;
}

function errorResponse(err: BookingError, origin: string | null): NextResponse {
  if (err.status >= 500) {
    console.error("[bookings] internal failure", {
      code: err.code,
      cause: err.cause,
    });
  }
  return attachCors(
    NextResponse.json({ success: false, error: err.userMessage, code: err.code }, { status: err.status }),
    origin,
  );
}

export async function POST(req: NextRequest) {
  const origin = req.headers.get("origin");

  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return errorResponse(BookingError.invalidPayload("Request body must be JSON"), origin);
  }

  const parsed = createBookingSchema.safeParse(json);
  if (!parsed.success) {
    const res = attachCors(
      NextResponse.json(
        {
          success: false,
          error: "Invalid booking data",
          code: "invalid_payload",
          issues: parsed.error.issues,
        },
        { status: 400 },
      ),
      origin,
    );
    return res;
  }

  let tenant: Awaited<ReturnType<typeof resolveTenantBySlug>> = null;
  try {
    tenant = await resolveTenantBySlug(parsed.data.tenantSlug);
  } catch (err) {
    console.warn(
      `[bookings] Tenant resolution failed for "${parsed.data.tenantSlug}". ` +
        (err instanceof Error ? err.message : String(err)),
    );
    return attachCors(
      NextResponse.json(
        { success: false, error: "Service temporarily unavailable", code: "service_unavailable" },
        { status: 503 },
      ),
      origin,
    );
  }
  if (!tenant) return errorResponse(BookingError.tenantNotFound(), origin);

  if (origin && !isOriginAllowed(tenant, origin)) {
    // Bare 403 — no CORS headers so the browser surfaces it as a network error,
    // which is the correct behaviour for an unallowed origin.
    return NextResponse.json(
      { success: false, error: "Origin not allowed", code: "origin_forbidden" },
      { status: 403 },
    );
  }

  try {
    const result = await createBookingFlow(tenant, parsed.data);

    // Confirmation email is best-effort — never blocks the response.
    sendBookingConfirmationEmail(result.bookingId, result.paymentUrl).catch((err) => {
      console.error("[bookings] confirmation email failed", {
        bookingId: result.bookingId,
        error: err instanceof Error ? err.message : err,
      });
    });

    return attachCors(
      NextResponse.json({
        success: true,
        bookingReference: result.bookingReference,
        paymentUrl: result.paymentUrl,
        totalAmount: result.totalAmount,
        currency: result.currency,
      }),
      origin,
    );
  } catch (err) {
    if (isBookingError(err)) return errorResponse(err, origin);
    return errorResponse(BookingError.internal(err), origin);
  }
}

export async function OPTIONS(req: NextRequest) {
  return attachCors(new NextResponse(null, { status: 204 }), req.headers.get("origin"));
}
