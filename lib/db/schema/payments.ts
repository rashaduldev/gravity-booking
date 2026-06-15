import {
  index,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/pg-core";
import { id, timestamps } from "./_shared";
import { bookings } from "./bookings";
import { tenants } from "./tenants";

export const paymentProviderEnum = pgEnum("payment_provider", ["paypal"]);

export const paymentStatusEnum = pgEnum("payment_status", [
  "initiated",
  "authorized",
  "captured",
  "failed",
  "refunded",
  "voided",
]);

export const payments = pgTable(
  "payments",
  {
    id: id(),
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    bookingId: text("booking_id")
      .notNull()
      .references(() => bookings.id, { onDelete: "cascade" }),
    provider: paymentProviderEnum("provider").notNull(),
    providerOrderId: varchar("provider_order_id", { length: 128 }),
    providerCaptureId: varchar("provider_capture_id", { length: 128 }),
    status: paymentStatusEnum("status").notNull().default("initiated"),
    amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
    currency: varchar("currency", { length: 3 }).notNull(),
    rawResponse: jsonb("raw_response").$type<Record<string, unknown>>(),
    ...timestamps,
  },
  (t) => [
    index("payments_booking_idx").on(t.bookingId),
    uniqueIndex("payments_provider_order_uq").on(t.provider, t.providerOrderId),
  ],
);

// Webhook event log — eventId is the idempotency key per provider.
export const paymentEvents = pgTable(
  "payment_events",
  {
    id: id(),
    paymentId: text("payment_id").references(() => payments.id, { onDelete: "cascade" }),
    provider: paymentProviderEnum("provider").notNull(),
    eventId: varchar("event_id", { length: 128 }).notNull(),
    eventType: varchar("event_type", { length: 100 }).notNull(),
    payload: jsonb("payload").notNull(),
    receivedAt: timestamp("received_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("payment_events_event_id_uq").on(t.provider, t.eventId)],
);

export type Payment = typeof payments.$inferSelect;
export type NewPayment = typeof payments.$inferInsert;
export type PaymentEvent = typeof paymentEvents.$inferSelect;
export type NewPaymentEvent = typeof paymentEvents.$inferInsert;
