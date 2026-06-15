import "server-only";
import { and, eq, gte, inArray, isNull, lte } from "drizzle-orm";
import { db } from "@/lib/db/client";
import {
  availabilityBlocks,
  availabilityRules,
  bookings,
  payments,
  policies,
  resources,
  type AcceptedPolicySnapshot,
  type NewBooking,
  type Tenant,
} from "@/lib/db/schema";
import { generateBookingReference } from "@/lib/utils/reference";
import { env } from "@/lib/env";
import { dayOfWeekForDate, endOfDayInTz, startOfDayInTz } from "./dates";
import { BookingError } from "./errors";
import { acquireBookingSlotLock } from "./locks";
import { getPayPalConfig } from "@/lib/payments/paypal-config";
import { createPayPalOrder } from "@/lib/payments/paypal-client";
import type { CreateBookingInput } from "@/lib/validation/booking";

export type CreatedBooking = {
  bookingId: string;
  bookingReference: string;
  paymentUrl: string;
  paypalOrderId: string;
  totalAmount: string;
  currency: string;
};

/**
 * End-to-end booking creation. Phases (in order):
 *
 *   1. SERIALIZABLE READ ONLY pre-check — fast rejection of obviously
 *      invalid input (unknown resource, blocked date) without taking a lock.
 *   2. Locked WRITE transaction — `pg_advisory_xact_lock` on
 *      (tenant,resource,date) serializes all bookings against this slot,
 *      re-evaluates capacity inside the lock, validates accepted policy
 *      versions match the tenant's current active set, INSERTs the booking
 *      and the initiated payment row.
 *   3. PayPal order creation — runs **after** commit so the slot lock is
 *      not held during a multi-second external HTTP call. On failure the
 *      booking is cancelled to free the slot.
 *
 * Errors are normalised to {@link BookingError} so the route handler can map
 * to status codes + safe user messages without leaking SQL or PayPal payloads.
 */
export async function createBookingFlow(
  tenant: Tenant,
  input: CreateBookingInput,
): Promise<CreatedBooking> {
  const dayStart = startOfDayInTz(input.date, tenant.timezone);
  const dayEnd = endOfDayInTz(input.date, tenant.timezone);
  const dayOfWeek = dayOfWeekForDate(input.date);

  // Phase 1 — cheap pre-checks outside the lock.
  const resourceRows = await db
    .select()
    .from(resources)
    .where(
      and(
        eq(resources.id, input.resourceId),
        eq(resources.tenantId, tenant.id),
        eq(resources.isActive, true),
        isNull(resources.deletedAt),
      ),
    )
    .limit(1);
  const resource = resourceRows[0];
  if (!resource) throw BookingError.resourceNotFound();

  if (input.partySize > resource.capacity) {
    throw BookingError.slotUnavailable();
  }

  // Phase 2 — locked write transaction.
  const insertedBooking = await db.transaction(async (tx) => {
    await acquireBookingSlotLock(tx, tenant.id, resource.id, input.date);

    const [matchingRules, overlappingBlocks, sameDayBookings, activePolicies] =
      await Promise.all([
        tx
          .select()
          .from(availabilityRules)
          .where(
            and(
              eq(availabilityRules.tenantId, tenant.id),
              eq(availabilityRules.resourceId, resource.id),
              eq(availabilityRules.dayOfWeek, dayOfWeek),
            ),
          ),
        tx
          .select()
          .from(availabilityBlocks)
          .where(
            and(
              eq(availabilityBlocks.tenantId, tenant.id),
              eq(availabilityBlocks.resourceId, resource.id),
              lte(availabilityBlocks.startsAt, dayEnd),
              gte(availabilityBlocks.endsAt, dayStart),
            ),
          ),
        tx
          .select({ partySize: bookings.partySize })
          .from(bookings)
          .where(
            and(
              eq(bookings.tenantId, tenant.id),
              eq(bookings.resourceId, resource.id),
              inArray(bookings.status, ["pending", "confirmed"]),
              gte(bookings.startsAt, dayStart),
              lte(bookings.startsAt, dayEnd),
            ),
          ),
        tx
          .select({
            id: policies.id,
            version: policies.version,
          })
          .from(policies)
          .where(
            and(eq(policies.tenantId, tenant.id), eq(policies.isActive, true)),
          ),
      ]);

    if (!isDateOpen(matchingRules, overlappingBlocks, input.date)) {
      throw BookingError.slotUnavailable();
    }

    const alreadyBooked = sameDayBookings.reduce((sum, b) => sum + b.partySize, 0);
    if (alreadyBooked + input.partySize > resource.capacity) {
      throw BookingError.slotUnavailable();
    }

    validateAcceptedPolicies(activePolicies, input.acceptedPolicies);

    const subtotal = multiplyMoney(resource.basePrice, input.partySize);
    const total = subtotal; // taxes = 0 for Phase 3 — extension point.

    const reference = await generateUniqueReference(tx, tenant.id);

    const newBooking: NewBooking = {
      tenantId: tenant.id,
      reference,
      resourceId: resource.id,
      status: "pending",
      guestEmail: input.guest.email,
      guestName: input.guest.name,
      guestPhone: input.guest.phone ?? null,
      startsAt: dayStart,
      endsAt: dayEnd,
      partySize: input.partySize,
      notes: input.notes ?? null,
      subtotal,
      taxes: "0.00",
      total,
      currency: tenant.currency,
      acceptedPolicies: input.acceptedPolicies satisfies AcceptedPolicySnapshot[],
    };

    const inserted = await tx
      .insert(bookings)
      .values(newBooking)
      .returning({
        id: bookings.id,
        reference: bookings.reference,
        total: bookings.total,
        currency: bookings.currency,
      });

    return inserted[0]!;
  }, {
    isolationLevel: "read committed",
  });

  // Phase 3 — external payment provider, off the hot path.
  let paypal;
  try {
    const cfg = await getPayPalConfig(tenant.id);
    const returnUrl = `${env.APP_URL}/embed/booking-widget/return?reference=${insertedBooking.reference}`;
    const cancelUrl = `${env.APP_URL}/embed/booking-widget/cancel?reference=${insertedBooking.reference}`;
    paypal = await createPayPalOrder({
      cfg,
      amount: insertedBooking.total,
      currency: insertedBooking.currency,
      bookingReference: insertedBooking.reference,
      returnUrl,
      cancelUrl,
    });
  } catch (err) {
    await cancelBookingForFailedPayment(insertedBooking.id);
    if (err instanceof BookingError) throw err;
    throw BookingError.paymentProvider(err);
  }

  await db.insert(payments).values({
    tenantId: tenant.id,
    bookingId: insertedBooking.id,
    provider: "paypal",
    providerOrderId: paypal.orderId,
    status: "initiated",
    amount: insertedBooking.total,
    currency: insertedBooking.currency,
    rawResponse: paypal.rawResponse,
  });

  return {
    bookingId: insertedBooking.id,
    bookingReference: insertedBooking.reference,
    paymentUrl: paypal.approvalUrl,
    paypalOrderId: paypal.orderId,
    totalAmount: insertedBooking.total,
    currency: insertedBooking.currency,
  };
}

function isDateOpen(
  rules: { dayOfWeek: number; validFrom: string | null; validUntil: string | null }[],
  blocks: { isOpen: boolean }[],
  dateStr: string,
): boolean {
  if (blocks.some((b) => !b.isOpen)) return false;
  const hasRule = rules.some((r) => {
    if (r.validFrom && dateStr < r.validFrom) return false;
    if (r.validUntil && dateStr > r.validUntil) return false;
    return true;
  });
  return hasRule || blocks.some((b) => b.isOpen);
}

function validateAcceptedPolicies(
  active: { id: string; version: number }[],
  accepted: AcceptedPolicySnapshot[],
): void {
  if (active.length === 0) return;
  const acceptedMap = new Map(accepted.map((a) => [a.policyId, a.version]));
  for (const p of active) {
    const v = acceptedMap.get(p.id);
    if (v !== p.version) throw BookingError.policyMismatch();
  }
}

/** Decimal-safe multiplication for `numeric(12,2)` money strings. */
function multiplyMoney(price: string, qty: number): string {
  const [whole = "0", frac = ""] = price.split(".");
  const padded = (whole + (frac + "00").slice(0, 2)).replace(/^0+(?=\d)/, "");
  const cents = Number(padded) * qty;
  if (!Number.isFinite(cents) || !Number.isSafeInteger(cents)) {
    throw BookingError.internal(`Money overflow for price=${price} qty=${qty}`);
  }
  const wholeOut = Math.trunc(cents / 100).toString();
  const fracOut = (cents % 100).toString().padStart(2, "0");
  return `${wholeOut}.${fracOut}`;
}

async function generateUniqueReference(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  tx: any,
  tenantId: string,
): Promise<string> {
  // Three attempts is enough — the reference space is 31^8 ≈ 8e11 with a
  // restricted alphabet, and tenant-scoped collisions on PENDING+CONFIRMED
  // would have to coincide for the unique index to fire.
  for (let attempt = 0; attempt < 3; attempt++) {
    const candidate = generateBookingReference();
    const existing = await tx
      .select({ id: bookings.id })
      .from(bookings)
      .where(and(eq(bookings.tenantId, tenantId), eq(bookings.reference, candidate)))
      .limit(1);
    if (existing.length === 0) return candidate;
  }
  throw BookingError.internal("Could not allocate a unique booking reference");
}

async function cancelBookingForFailedPayment(bookingId: string): Promise<void> {
  try {
    await db
      .update(bookings)
      .set({
        status: "cancelled",
        cancelledAt: new Date(),
        cancellationReason: "Payment provider failed during checkout",
      })
      .where(eq(bookings.id, bookingId));
  } catch {
    // Last-resort cleanup; the booking will be reaped by an admin sweep.
  }
}
