import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import {
  bookings,
  paymentEvents,
  payments,
  type NewPaymentEvent,
} from "@/lib/db/schema";
import { sendBookingConfirmationEmail } from "@/lib/email/purelemail";
import { getPayPalConfig } from "./paypal-config";
import {
  capturePayPalOrder,
  verifyWebhookSignature,
  type WebhookHeaders,
} from "./paypal-client";

/**
 * Outcome contract for the webhook processor. The route handler maps these
 * to HTTP status codes — keeping the mapping there means this module never
 * imports NextResponse and can be exercised from tests directly.
 */
export type WebhookOutcome =
  | { kind: "ok"; reason: "processed" | "duplicate" | "ignored_event"; bookingId?: string }
  | { kind: "invalid"; reason: string }
  | { kind: "not_found"; reason: string }
  | { kind: "unauthorized"; reason: string }
  | { kind: "error"; reason: string };

type ParsedEvent = {
  id: string;
  eventType: string;
  resourceType: string | null;
  orderId: string | null;
};

const HANDLED_EVENT_TYPES = new Set([
  "CHECKOUT.ORDER.APPROVED",
  "PAYMENT.CAPTURE.COMPLETED",
]);

/**
 * Drives the PayPal webhook lifecycle from a verified-or-not raw event:
 *
 *   1. Schema-validate the envelope and extract the provider order id.
 *   2. Resolve the payment row that owns this order — short-circuit 404 on
 *      unknown orders (without exposing why) so we never leak existence
 *      checks to anonymous callers.
 *   3. Verify the signature against the *owning tenant's* webhook id.
 *   4. Idempotent insert into `payment_events`. A duplicate event id means
 *      we have already processed this delivery — return 200 OK without
 *      re-running side effects.
 *   5. Capture the order on PayPal's side (outside the DB transaction).
 *   6. In one transaction: flip payment to `captured`, booking to
 *      `confirmed`, stash the capture id and raw response for audit.
 *   7. Fire-and-forget confirmation email.
 */
export async function processPayPalWebhook(
  headers: WebhookHeaders,
  rawEvent: unknown,
): Promise<WebhookOutcome> {
  const parsed = parseEvent(rawEvent);
  if (!parsed) {
    return { kind: "invalid", reason: "schema" };
  }

  if (!HANDLED_EVENT_TYPES.has(parsed.eventType)) {
    // Ack-and-drop unknown event types so PayPal stops retrying. The raw
    // payload is not persisted for ignored events — it would just pollute
    // payment_events without ever being read.
    logEvent("ignored", parsed, { reason: "unhandled_event_type" });
    return { kind: "ok", reason: "ignored_event" };
  }

  if (!parsed.orderId) {
    return { kind: "invalid", reason: "missing_order_id" };
  }

  // Anonymous payload — look up the payment to discover the owning tenant.
  // No CORS / no auth on this endpoint, so resolution is the only thing
  // tying an incoming POST to a tenant-scoped action.
  const [paymentRow] = await db
    .select({
      paymentId: payments.id,
      paymentStatus: payments.status,
      tenantId: payments.tenantId,
      bookingId: payments.bookingId,
      bookingStatus: bookings.status,
    })
    .from(payments)
    .innerJoin(bookings, eq(bookings.id, payments.bookingId))
    .where(
      and(
        eq(payments.provider, "paypal"),
        eq(payments.providerOrderId, parsed.orderId),
      ),
    )
    .limit(1);

  if (!paymentRow) {
    logEvent("not_found", parsed, { providerOrderIdTail: tail(parsed.orderId) });
    return { kind: "not_found", reason: "order_unknown" };
  }

  const cfg = await getPayPalConfig(paymentRow.tenantId);
  if (!cfg.webhookId) {
    // No webhook id configured = we can't safely verify. Fail closed.
    logEvent("rejected", parsed, {
      tenantId: paymentRow.tenantId,
      reason: "webhook_id_not_configured",
    });
    return { kind: "unauthorized", reason: "verification_unavailable" };
  }

  const signatureOk = await verifyWebhookSignature(cfg, cfg.webhookId, headers, rawEvent);
  if (!signatureOk) {
    logEvent("rejected", parsed, {
      tenantId: paymentRow.tenantId,
      reason: "signature_invalid",
    });
    return { kind: "unauthorized", reason: "signature_invalid" };
  }

  // Idempotent insert. The unique index on (provider, event_id) is the
  // serialisation point — if two concurrent deliveries land here, exactly
  // one wins the insert and proceeds; the other gets an empty returning
  // and bails out as a duplicate.
  const inserted = await db
    .insert(paymentEvents)
    .values({
      paymentId: paymentRow.paymentId,
      provider: "paypal",
      eventId: parsed.id,
      eventType: parsed.eventType,
      payload: rawEvent as NewPaymentEvent["payload"],
    } satisfies NewPaymentEvent)
    .onConflictDoNothing({ target: [paymentEvents.provider, paymentEvents.eventId] })
    .returning({ id: paymentEvents.id });

  if (inserted.length === 0) {
    logEvent("duplicate", parsed, {
      tenantId: paymentRow.tenantId,
      bookingId: paymentRow.bookingId,
    });
    return { kind: "ok", reason: "duplicate", bookingId: paymentRow.bookingId };
  }

  // If the payment is already in a terminal captured state we still recorded
  // the new event row above (audit), but skip re-capture and side effects.
  if (paymentRow.paymentStatus === "captured") {
    logEvent("already_captured", parsed, {
      tenantId: paymentRow.tenantId,
      bookingId: paymentRow.bookingId,
    });
    return { kind: "ok", reason: "duplicate", bookingId: paymentRow.bookingId };
  }

  // Capture happens OUTSIDE the DB transaction — PayPal HTTP calls run for
  // seconds and we must not hold any row locks while we wait.
  let capture;
  try {
    capture = await capturePayPalOrder(cfg, parsed.orderId);
  } catch (err) {
    logEvent("capture_failed", parsed, {
      tenantId: paymentRow.tenantId,
      bookingId: paymentRow.bookingId,
      error: err instanceof Error ? err.message : "unknown",
    });
    return { kind: "error", reason: "capture_failed" };
  }

  // Atomic state transition. SELECT FOR UPDATE pins the rows we are about
  // to flip so a parallel race (e.g. capture-completed arriving while
  // order-approved is still in flight) can't double-write.
  await db.transaction(async (tx) => {
    await tx.execute(sql`
      SELECT id FROM payments WHERE id = ${paymentRow.paymentId} FOR UPDATE
    `);
    await tx
      .update(payments)
      .set({
        status: "captured",
        providerCaptureId: capture.captureId,
        rawResponse: capture.rawResponse,
      })
      .where(eq(payments.id, paymentRow.paymentId));

    await tx
      .update(bookings)
      .set({ status: "confirmed" })
      .where(
        and(
          eq(bookings.id, paymentRow.bookingId),
          eq(bookings.status, "pending"),
        ),
      );
  });

  logEvent("processed", parsed, {
    tenantId: paymentRow.tenantId,
    bookingId: paymentRow.bookingId,
    captureIdTail: tail(capture.captureId),
    alreadyCapturedAtProvider: capture.alreadyCaptured,
  });

  // Confirmation email is best-effort — failures are surfaced in email_log,
  // never to the webhook caller.
  sendBookingConfirmationEmail(paymentRow.bookingId).catch((err) => {
    console.error("[paypal-webhook] confirmation email failed", {
      bookingId: paymentRow.bookingId,
      error: err instanceof Error ? err.message : err,
    });
  });

  return { kind: "ok", reason: "processed", bookingId: paymentRow.bookingId };
}

function parseEvent(raw: unknown): ParsedEvent | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const id = typeof r.id === "string" ? r.id : null;
  const eventType = typeof r.event_type === "string" ? r.event_type : null;
  const resourceType = typeof r.resource_type === "string" ? r.resource_type : null;
  if (!id || !eventType) return null;

  const resource = (r.resource as Record<string, unknown> | undefined) ?? undefined;
  const orderId = extractOrderId(eventType, resource);

  return { id, eventType, resourceType, orderId };
}

/**
 * CHECKOUT.ORDER.* events put the order id directly on resource.id.
 * PAYMENT.CAPTURE.* events put the capture id on resource.id, and the
 * related order id under supplementary_data.related_ids.order_id.
 */
function extractOrderId(
  eventType: string,
  resource: Record<string, unknown> | undefined,
): string | null {
  if (!resource) return null;

  if (eventType.startsWith("CHECKOUT.ORDER.")) {
    return typeof resource.id === "string" ? resource.id : null;
  }

  if (eventType.startsWith("PAYMENT.CAPTURE.")) {
    const sup = resource.supplementary_data as
      | { related_ids?: { order_id?: unknown } }
      | undefined;
    const orderId = sup?.related_ids?.order_id;
    return typeof orderId === "string" ? orderId : null;
  }

  return typeof resource.id === "string" ? resource.id : null;
}

/** Last 8 characters of an opaque id — enough for log correlation, not enough to replay. */
function tail(value: string): string {
  return value.length <= 8 ? value : `…${value.slice(-8)}`;
}

/**
 * Structured webhook logger. Always emits event_type and a redacted event_id;
 * never logs the full payload (it is already persisted to payment_events for
 * audit). Extra fields are merged in for the specific decision being made.
 */
function logEvent(
  decision: string,
  parsed: ParsedEvent,
  extras: Record<string, unknown>,
): void {
  console.info("[paypal-webhook]", {
    decision,
    eventType: parsed.eventType,
    eventIdTail: tail(parsed.id),
    ...extras,
  });
}
