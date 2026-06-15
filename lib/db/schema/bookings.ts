import {
  index,
  integer,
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
import { resources } from "./resources";
import { tenants } from "./tenants";
import type { AcceptedPolicySnapshot } from "./policies";

export const bookingStatusEnum = pgEnum("booking_status", [
  "pending",
  "confirmed",
  "cancelled",
  "refunded",
  "no_show",
  "completed",
]);

// Guest checkout — intentionally no FK to any user table.
export const bookings = pgTable(
  "bookings",
  {
    id: id(),
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    // Human-readable reference shown to guests (e.g. GL-7F3A2K)
    reference: varchar("reference", { length: 16 }).notNull(),
    resourceId: text("resource_id")
      .notNull()
      .references(() => resources.id),
    status: bookingStatusEnum("status").notNull().default("pending"),

    guestEmail: varchar("guest_email", { length: 254 }).notNull(),
    guestName: varchar("guest_name", { length: 200 }).notNull(),
    guestPhone: varchar("guest_phone", { length: 32 }),

    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    partySize: integer("party_size").notNull().default(1),
    notes: text("notes"),

    subtotal: numeric("subtotal", { precision: 12, scale: 2 }).notNull(),
    taxes: numeric("taxes", { precision: 12, scale: 2 }).notNull().default("0"),
    total: numeric("total", { precision: 12, scale: 2 }).notNull(),
    currency: varchar("currency", { length: 3 }).notNull(),

    // Immutable snapshot of policy versions accepted at checkout — legal proof
    acceptedPolicies: jsonb("accepted_policies")
      .$type<AcceptedPolicySnapshot[]>()
      .notNull()
      .default([]),

    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
    cancellationReason: text("cancellation_reason"),

    ...timestamps,
  },
  (t) => [
    uniqueIndex("bookings_tenant_ref_uq").on(t.tenantId, t.reference),
    index("bookings_tenant_status_idx").on(t.tenantId, t.status),
    index("bookings_resource_range_idx").on(t.resourceId, t.startsAt, t.endsAt),
    index("bookings_guest_email_idx").on(t.guestEmail),
  ],
);

export type Booking = typeof bookings.$inferSelect;
export type NewBooking = typeof bookings.$inferInsert;
export type BookingStatus = (typeof bookingStatusEnum.enumValues)[number];
