import {
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  varchar,
} from "drizzle-orm/pg-core";
import { id, softDeleteColumn, timestamps } from "./_shared";
import { tenants } from "./tenants";

export const resources = pgTable(
  "resources",
  {
    id: id(),
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 200 }).notNull(),
    description: text("description"),
    capacity: integer("capacity").notNull().default(1),
    basePrice: numeric("base_price", { precision: 12, scale: 2 }).notNull(),
    // null = full-day resource; otherwise minute-granular slot length
    durationMinutes: integer("duration_minutes"),
    isActive: boolean("is_active").notNull().default(true),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().default({}),
    ...timestamps,
    ...softDeleteColumn,
  },
  (t) => [index("resources_tenant_idx").on(t.tenantId)],
);

export type Resource = typeof resources.$inferSelect;
export type NewResource = typeof resources.$inferInsert;
