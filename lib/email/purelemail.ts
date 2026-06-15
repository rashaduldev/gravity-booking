import "server-only";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db/client";
import {
  bookings,
  emailLog,
  policies,
  resources,
  tenants,
  type AcceptedPolicySnapshot,
} from "@/lib/db/schema";
import { formatDateInTz } from "@/lib/booking/dates";
import { getEmailConfig } from "./config";
import {
  renderBookingConfirmation,
  type BookingConfirmationData,
} from "./templates/booking-confirmation";
import { getTransport } from "./transport";

export type SendResult =
  | { ok: true; messageId: string }
  | { ok: false; error: string };

/**
 * Send the guest-facing booking confirmation. Loads the full booking +
 * tenant + resource + accepted-policy titles in a single batched read,
 * resolves the tenant's SMTP credentials, and writes an `email_log` row
 * for audit regardless of outcome.
 *
 * Designed to be fire-and-forget — failures are logged but never thrown
 * back to the caller. The booking record is the source of truth.
 */
export async function sendBookingConfirmationEmail(
  bookingId: string,
  paymentUrl?: string,
): Promise<SendResult> {
  const [bookingRow] = await db
    .select({
      booking: bookings,
      tenant: tenants,
      resource: resources,
    })
    .from(bookings)
    .innerJoin(tenants, eq(tenants.id, bookings.tenantId))
    .innerJoin(resources, eq(resources.id, bookings.resourceId))
    .where(eq(bookings.id, bookingId))
    .limit(1);

  if (!bookingRow) {
    return { ok: false, error: "Booking not found" };
  }

  const { booking, tenant, resource } = bookingRow;

  const policyTitles = await loadPolicyTitles(tenant.id, booking.acceptedPolicies);

  const data: BookingConfirmationData = {
    tenantName: tenant.name,
    bookingReference: booking.reference,
    guestName: booking.guestName,
    resourceName: resource.name,
    date: formatDateInTz(booking.startsAt, tenant.timezone),
    partySize: booking.partySize,
    total: booking.total,
    currency: booking.currency,
    paymentUrl,
    policies: policyTitles,
  };

  const rendered = renderBookingConfirmation(data);

  let logRow:
    | { id: string }
    | undefined;
  try {
    const cfg = await getEmailConfig(tenant.id);

    const queued = await db
      .insert(emailLog)
      .values({
        tenantId: tenant.id,
        bookingId: booking.id,
        toAddress: booking.guestEmail,
        template: "booking_confirmation",
        subject: rendered.subject,
        status: "queued",
      })
      .returning({ id: emailLog.id });
    logRow = queued[0];

    const transport = getTransport(cfg);
    const info = await transport.sendMail({
      from: cfg.from,
      to: booking.guestEmail,
      replyTo: cfg.replyTo,
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
    });

    if (logRow) {
      await db
        .update(emailLog)
        .set({
          status: "sent",
          providerMessageId: info.messageId ?? null,
          sentAt: new Date(),
        })
        .where(eq(emailLog.id, logRow.id));
    }

    return { ok: true, messageId: info.messageId ?? "" };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown SMTP error";
    if (logRow) {
      await db
        .update(emailLog)
        .set({ status: "failed", error: message })
        .where(eq(emailLog.id, logRow.id))
        .catch(() => undefined);
    }
    return { ok: false, error: message };
  }
}

async function loadPolicyTitles(
  tenantId: string,
  accepted: AcceptedPolicySnapshot[],
): Promise<{ title: string; version: number }[]> {
  if (accepted.length === 0) return [];
  const rows = await db
    .select({ id: policies.id, title: policies.title })
    .from(policies)
    .where(
      and(
        eq(policies.tenantId, tenantId),
        inArray(
          policies.id,
          accepted.map((p) => p.policyId),
        ),
      ),
    );
  const byId = new Map(rows.map((r) => [r.id, r.title]));
  return accepted
    .map((a) => {
      const title = byId.get(a.policyId);
      return title ? { title, version: a.version } : null;
    })
    .filter((p): p is { title: string; version: number } => p !== null);
}
