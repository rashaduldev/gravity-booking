import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { faqItems, teamMembers, testimonials } from "@/lib/db/schema";

/**
 * Stable DTOs for the public-facing marketing content (testimonials, team,
 * FAQ). Components consume these shapes and never the raw drizzle rows — so
 * the same components work against a future WordPress backend by swapping
 * the adapter.
 *
 * Every list function returns an empty array on DB failure or when nothing is
 * published; the consuming component falls back to its built-in DEFAULTS so
 * the layout never collapses.
 */

export type MarketingTestimonial = {
  id: string;
  authorName: string;
  authorRole: string | null;
  quote: string;
  rating: number;
  avatarUrl: string | null;
};

export type MarketingTeamMember = {
  id: string;
  name: string;
  role: string;
  bio: string | null;
  photoUrl: string | null;
  initials: string;
};

export type MarketingFaqItem = {
  id: string;
  question: string;
  answer: string;
  tag: string;
};

function safeWarn(scope: string, err: unknown) {
  console.warn(
    `[marketing/${scope}] DB read failed; returning empty list. ` +
      (err instanceof Error ? err.message : String(err)),
  );
}

function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase() ?? "").join("") || "?";
}

export async function listMarketingTestimonials(
  tenantId: string,
): Promise<MarketingTestimonial[]> {
  try {
    const rows = await db
      .select({
        id: testimonials.id,
        authorName: testimonials.authorName,
        authorRole: testimonials.authorRole,
        quote: testimonials.quote,
        rating: testimonials.rating,
        avatarUrl: testimonials.avatarUrl,
      })
      .from(testimonials)
      .where(
        and(eq(testimonials.tenantId, tenantId), eq(testimonials.isPublished, true)),
      )
      .orderBy(asc(testimonials.sortIndex), asc(testimonials.createdAt));
    return rows;
  } catch (err) {
    safeWarn("testimonials", err);
    return [];
  }
}

export async function listMarketingTeam(tenantId: string): Promise<MarketingTeamMember[]> {
  try {
    const rows = await db
      .select({
        id: teamMembers.id,
        name: teamMembers.name,
        role: teamMembers.role,
        bio: teamMembers.bio,
        photoUrl: teamMembers.photoUrl,
      })
      .from(teamMembers)
      .where(
        and(eq(teamMembers.tenantId, tenantId), eq(teamMembers.isPublished, true)),
      )
      .orderBy(asc(teamMembers.sortIndex), asc(teamMembers.createdAt));
    return rows.map((r) => ({ ...r, initials: initialsFromName(r.name) }));
  } catch (err) {
    safeWarn("team", err);
    return [];
  }
}

export async function listMarketingFaq(
  tenantId: string,
  opts: { tag?: string } = {},
): Promise<MarketingFaqItem[]> {
  try {
    const filters = [
      eq(faqItems.tenantId, tenantId),
      eq(faqItems.isPublished, true),
    ];
    if (opts.tag) filters.push(eq(faqItems.tag, opts.tag));
    const rows = await db
      .select({
        id: faqItems.id,
        question: faqItems.question,
        answer: faqItems.answer,
        tag: faqItems.tag,
      })
      .from(faqItems)
      .where(and(...filters))
      .orderBy(asc(faqItems.sortIndex), asc(faqItems.createdAt));
    return rows;
  } catch (err) {
    safeWarn("faq", err);
    return [];
  }
}
