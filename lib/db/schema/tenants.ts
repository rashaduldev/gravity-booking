import { boolean, jsonb, pgTable, uniqueIndex, varchar } from "drizzle-orm/pg-core";
import { id, softDeleteColumn, timestamps } from "./_shared";

export const tenants = pgTable(
  "tenants",
  {
    id: id(),
    slug: varchar("slug", { length: 64 }).notNull(),
    name: varchar("name", { length: 200 }).notNull(),
    allowedOrigins: jsonb("allowed_origins").$type<string[]>().notNull().default([]),
    timezone: varchar("timezone", { length: 64 }).notNull().default("UTC"),
    currency: varchar("currency", { length: 3 }).notNull().default("USD"),
    isActive: boolean("is_active").notNull().default(true),
    ...timestamps,
    ...softDeleteColumn,
  },
  (t) => [uniqueIndex("tenants_slug_uq").on(t.slug)],
);

export type Tenant = typeof tenants.$inferSelect;
export type NewTenant = typeof tenants.$inferInsert;
