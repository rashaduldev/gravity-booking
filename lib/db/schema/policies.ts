import {
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";
import { id } from "./_shared";
import { tenants } from "./tenants";

export const policyKindEnum = pgEnum("policy_kind", [
  "terms",
  "cancellation",
  "privacy",
  "refund",
]);

// Versioned policy documents. Admin edits create new versions; existing
// bookings carry a snapshot of (id, version) they accepted at checkout.
export const policies = pgTable(
  "policies",
  {
    id: id(),
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    kind: policyKindEnum("kind").notNull(),
    version: integer("version").notNull().default(1),
    title: varchar("title", { length: 200 }).notNull(),
    bodyMarkdown: text("body_markdown").notNull(),
    isActive: boolean("is_active").notNull().default(true),
    effectiveFrom: timestamp("effective_from", { withTimezone: true })
      .notNull()
      .defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("policies_tenant_kind_idx").on(t.tenantId, t.kind, t.isActive)],
);

export type Policy = typeof policies.$inferSelect;
export type NewPolicy = typeof policies.$inferInsert;
export type AcceptedPolicySnapshot = { policyId: string; version: number };
