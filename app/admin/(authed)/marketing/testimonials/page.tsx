import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { Pencil, Star } from "lucide-react";
import { PageHeader } from "@/components/admin/page-header";
import { DeleteButton } from "@/components/admin/marketing/delete-button";
import { FormShell } from "@/components/admin/marketing/form-shell";
import { TestimonialForm } from "@/components/admin/marketing/testimonial-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireAdmin } from "@/lib/auth/guard";
import { db } from "@/lib/db/client";
import { testimonials } from "@/lib/db/schema";
import { deleteTestimonial } from "../actions";

export const metadata = {
  title: "Testimonials · Gravity Lines",
};

export const dynamic = "force-dynamic";

type Search = { edit?: string };

async function safeList(tenantId: string) {
  try {
    return await db
      .select()
      .from(testimonials)
      .where(eq(testimonials.tenantId, tenantId))
      .orderBy(asc(testimonials.sortIndex), asc(testimonials.createdAt));
  } catch (err) {
    console.warn("[admin/testimonials] list failed", err);
    return [];
  }
}

export default async function TestimonialsAdminPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const { tenant } = await requireAdmin();
  const { edit } = await searchParams;
  const rows = await safeList(tenant.id);

  let editing: (typeof rows)[number] | null = null;
  if (edit) {
    try {
      const found = await db
        .select()
        .from(testimonials)
        .where(and(eq(testimonials.id, edit), eq(testimonials.tenantId, tenant.id)))
        .limit(1);
      editing = found[0] ?? null;
      if (!editing) notFound();
    } catch {
      editing = null;
    }
  }

  return (
    <>
      <PageHeader
        title="Testimonials"
        description="Quotes shown on the homepage. Empty list falls back to built-in defaults."
      />
      <div className="grid gap-6 p-4 lg:p-8">
        <FormShell
          title={editing ? "Edit testimonial" : "Add a testimonial"}
          description={
            editing
              ? `Editing "${editing.authorName}". Changes go live immediately.`
              : "Add a customer quote. Lower sort order shows first."
          }
        >
          <TestimonialForm
            key={editing?.id ?? "new"}
            defaults={editing ?? undefined}
          />
        </FormShell>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">All testimonials</CardTitle>
            <CardDescription>
              {rows.length === 0
                ? "No testimonials yet — the homepage shows built-in dummy data."
                : `${rows.length} total. Click edit to update or remove.`}
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {rows.length === 0 ? (
              <div className="border-t border-dashed border-neutral-200 px-6 py-10 text-center text-sm text-neutral-500">
                Nothing here yet.
              </div>
            ) : (
              <ul className="divide-y divide-neutral-100 border-t border-neutral-100">
                {rows.map((r) => (
                  <li key={r.id} className="flex items-start gap-3 p-4">
                    <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full border border-neutral-200 bg-neutral-100">
                      {r.avatarUrl ? (
                        <Image
                          src={r.avatarUrl}
                          alt=""
                          fill
                          sizes="48px"
                          className="object-cover"
                          unoptimized
                        />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center text-xs font-semibold text-neutral-500">
                          {r.authorName.slice(0, 2).toUpperCase()}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-neutral-900">{r.authorName}</span>
                        {r.authorRole ? (
                          <span className="text-xs text-neutral-500">{r.authorRole}</span>
                        ) : null}
                        <span className="inline-flex items-center gap-0.5 text-amber-500">
                          {Array.from({ length: r.rating }).map((_, i) => (
                            <Star key={i} className="h-3 w-3 fill-current" aria-hidden />
                          ))}
                        </span>
                        {!r.isPublished ? (
                          <span className="rounded-full border border-neutral-200 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                            Hidden
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1 line-clamp-2 text-sm text-neutral-600">{r.quote}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Link
                        href={{
                          pathname: "/admin/marketing/testimonials",
                          query: { edit: r.id },
                        }}
                        className="inline-flex h-8 items-center gap-1 rounded-md border border-neutral-200 bg-white px-2 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-50"
                      >
                        <Pencil className="h-3 w-3" aria-hidden />
                        Edit
                      </Link>
                      <DeleteButton
                        label={r.authorName}
                        action={deleteTestimonial.bind(null, r.id)}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
