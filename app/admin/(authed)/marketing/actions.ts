"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth/guard";
import { db } from "@/lib/db/client";
import { faqItems, teamMembers, testimonials } from "@/lib/db/schema";
import {
  faqItemInputSchema,
  teamMemberInputSchema,
  testimonialInputSchema,
} from "@/lib/validation/marketing";

export type ActionResult =
  | { ok: true }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

function fieldErrorsFromZod(issues: ReadonlyArray<{ path: ReadonlyArray<PropertyKey>; message: string }>) {
  const out: Record<string, string> = {};
  for (const i of issues) {
    const key = i.path.map((p) => String(p)).join(".") || "_form";
    if (!out[key]) out[key] = i.message;
  }
  return out;
}

function formObject(form: FormData): Record<string, FormDataEntryValue> {
  const obj: Record<string, FormDataEntryValue> = {};
  for (const [k, v] of form.entries()) obj[k] = v;
  return obj;
}

// ─────────────── Testimonials ───────────────

async function upsertTestimonialServer(
  form: FormData,
  id: string | null,
): Promise<ActionResult> {
  const { tenant } = await requireAdmin();
  const raw = formObject(form);
  // Hidden inputs that arrive as "" from the upload widget — coerce to null
  // so the validation schema's optional-url path triggers.
  if (raw.avatarUrl === "") delete raw.avatarUrl;
  // Checkbox: present → "on", absent → undefined. Normalise to boolean.
  raw.isPublished = form.get("isPublished") ? "true" : "false";

  const parsed = testimonialInputSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Please fix the highlighted fields.",
      fieldErrors: fieldErrorsFromZod(parsed.error.issues),
    };
  }

  try {
    if (id) {
      await db
        .update(testimonials)
        .set({ ...parsed.data, updatedAt: new Date() })
        .where(and(eq(testimonials.id, id), eq(testimonials.tenantId, tenant.id)));
    } else {
      await db.insert(testimonials).values({ ...parsed.data, tenantId: tenant.id });
    }
  } catch (err) {
    console.error("[admin/testimonials] write failed", err);
    return { ok: false, error: "Database write failed. Please try again." };
  }

  revalidatePath("/admin/marketing/testimonials");
  revalidatePath("/");
  return { ok: true };
}

export async function createTestimonial(_prev: ActionResult, form: FormData) {
  return upsertTestimonialServer(form, null);
}

export async function updateTestimonial(id: string, _prev: ActionResult, form: FormData) {
  const result = await upsertTestimonialServer(form, id);
  if (!result.ok) return result;
  redirect("/admin/marketing/testimonials");
}

export async function deleteTestimonial(id: string) {
  const { tenant } = await requireAdmin();
  await db
    .delete(testimonials)
    .where(and(eq(testimonials.id, id), eq(testimonials.tenantId, tenant.id)));
  revalidatePath("/admin/marketing/testimonials");
  revalidatePath("/");
}

// ─────────────── Team ───────────────

async function upsertTeamServer(form: FormData, id: string | null): Promise<ActionResult> {
  const { tenant } = await requireAdmin();
  const raw = formObject(form);
  if (raw.photoUrl === "") delete raw.photoUrl;
  raw.isPublished = form.get("isPublished") ? "true" : "false";

  const parsed = teamMemberInputSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Please fix the highlighted fields.",
      fieldErrors: fieldErrorsFromZod(parsed.error.issues),
    };
  }

  try {
    if (id) {
      await db
        .update(teamMembers)
        .set({ ...parsed.data, updatedAt: new Date() })
        .where(and(eq(teamMembers.id, id), eq(teamMembers.tenantId, tenant.id)));
    } else {
      await db.insert(teamMembers).values({ ...parsed.data, tenantId: tenant.id });
    }
  } catch (err) {
    console.error("[admin/team] write failed", err);
    return { ok: false, error: "Database write failed. Please try again." };
  }

  revalidatePath("/admin/marketing/team");
  revalidatePath("/sobre");
  return { ok: true };
}

export async function createTeamMember(_prev: ActionResult, form: FormData) {
  return upsertTeamServer(form, null);
}

export async function updateTeamMember(id: string, _prev: ActionResult, form: FormData) {
  const result = await upsertTeamServer(form, id);
  if (!result.ok) return result;
  redirect("/admin/marketing/team");
}

export async function deleteTeamMember(id: string) {
  const { tenant } = await requireAdmin();
  await db
    .delete(teamMembers)
    .where(and(eq(teamMembers.id, id), eq(teamMembers.tenantId, tenant.id)));
  revalidatePath("/admin/marketing/team");
  revalidatePath("/sobre");
}

// ─────────────── FAQ ───────────────

async function upsertFaqServer(form: FormData, id: string | null): Promise<ActionResult> {
  const { tenant } = await requireAdmin();
  const raw = formObject(form);
  raw.isPublished = form.get("isPublished") ? "true" : "false";

  const parsed = faqItemInputSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Please fix the highlighted fields.",
      fieldErrors: fieldErrorsFromZod(parsed.error.issues),
    };
  }

  try {
    if (id) {
      await db
        .update(faqItems)
        .set({ ...parsed.data, updatedAt: new Date() })
        .where(and(eq(faqItems.id, id), eq(faqItems.tenantId, tenant.id)));
    } else {
      await db.insert(faqItems).values({ ...parsed.data, tenantId: tenant.id });
    }
  } catch (err) {
    console.error("[admin/faq] write failed", err);
    return { ok: false, error: "Database write failed. Please try again." };
  }

  revalidatePath("/admin/marketing/faq");
  revalidatePath("/");
  revalidatePath("/servicos");
  revalidatePath("/contato");
  return { ok: true };
}

export async function createFaqItem(_prev: ActionResult, form: FormData) {
  return upsertFaqServer(form, null);
}

export async function updateFaqItem(id: string, _prev: ActionResult, form: FormData) {
  const result = await upsertFaqServer(form, id);
  if (!result.ok) return result;
  redirect("/admin/marketing/faq");
}

export async function deleteFaqItem(id: string) {
  const { tenant } = await requireAdmin();
  await db
    .delete(faqItems)
    .where(and(eq(faqItems.id, id), eq(faqItems.tenantId, tenant.id)));
  revalidatePath("/admin/marketing/faq");
  revalidatePath("/");
  revalidatePath("/servicos");
  revalidatePath("/contato");
}
