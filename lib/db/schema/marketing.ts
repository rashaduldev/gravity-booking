import {
  boolean,
  index,
  integer,
  pgTable,
  text,
  varchar,
} from "drizzle-orm/pg-core";
import { id, timestamps } from "./_shared";
import { tenants } from "./tenants";

/**
 * Customer testimonials shown on the marketing site. Each tenant maintains
 * its own list; when the list is empty, the public page falls back to a
 * built-in dummy set so the layout never breaks.
 */
export const testimonials = pgTable(
  "testimonials",
  {
    id: id(),
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    authorName: varchar("author_name", { length: 120 }).notNull(),
    authorRole: varchar("author_role", { length: 160 }),
    quote: text("quote").notNull(),
    rating: integer("rating").notNull().default(5),
    avatarUrl: text("avatar_url"),
    isPublished: boolean("is_published").notNull().default(true),
    sortIndex: integer("sort_index").notNull().default(0),
    ...timestamps,
  },
  (t) => [index("testimonials_tenant_published_idx").on(t.tenantId, t.isPublished)],
);

export type Testimonial = typeof testimonials.$inferSelect;
export type NewTestimonial = typeof testimonials.$inferInsert;

/**
 * Team members shown on the About page.
 */
export const teamMembers = pgTable(
  "team_members",
  {
    id: id(),
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 120 }).notNull(),
    role: varchar("role", { length: 160 }).notNull(),
    bio: text("bio"),
    photoUrl: text("photo_url"),
    isPublished: boolean("is_published").notNull().default(true),
    sortIndex: integer("sort_index").notNull().default(0),
    ...timestamps,
  },
  (t) => [index("team_members_tenant_published_idx").on(t.tenantId, t.isPublished)],
);

export type TeamMember = typeof teamMembers.$inferSelect;
export type NewTeamMember = typeof teamMembers.$inferInsert;

/**
 * FAQ items shown on the home, services, and contact pages. Pages can filter
 * by tag (e.g. "contact" or "services") so a single table powers every FAQ.
 */
export const faqItems = pgTable(
  "faq_items",
  {
    id: id(),
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    question: text("question").notNull(),
    answer: text("answer").notNull(),
    tag: varchar("tag", { length: 40 }).notNull().default("general"),
    isPublished: boolean("is_published").notNull().default(true),
    sortIndex: integer("sort_index").notNull().default(0),
    ...timestamps,
  },
  (t) => [index("faq_items_tenant_tag_idx").on(t.tenantId, t.tag, t.isPublished)],
);

export type FaqItem = typeof faqItems.$inferSelect;
export type NewFaqItem = typeof faqItems.$inferInsert;
