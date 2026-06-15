import { index, pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { id } from "./_shared";
import { bookings } from "./bookings";
import { tenants } from "./tenants";

export const emailLog = pgTable(
  "email_log",
  {
    id: id(),
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    bookingId: text("booking_id").references(() => bookings.id, { onDelete: "set null" }),
    toAddress: varchar("to_address", { length: 254 }).notNull(),
    template: varchar("template", { length: 80 }).notNull(),
    subject: varchar("subject", { length: 300 }).notNull(),
    status: varchar("status", { length: 20 }).notNull(), // queued | sent | failed
    providerMessageId: varchar("provider_message_id", { length: 200 }),
    error: text("error"),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("email_log_booking_idx").on(t.bookingId)],
);

export type EmailLog = typeof emailLog.$inferSelect;
export type NewEmailLog = typeof emailLog.$inferInsert;
