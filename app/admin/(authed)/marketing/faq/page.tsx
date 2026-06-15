import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { Pencil } from "lucide-react";
import { PageHeader } from "@/components/admin/page-header";
import { DeleteButton } from "@/components/admin/marketing/delete-button";
import { FaqForm } from "@/components/admin/marketing/faq-form";
import { FormShell } from "@/components/admin/marketing/form-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireAdmin } from "@/lib/auth/guard";
import { db } from "@/lib/db/client";
import { faqItems } from "@/lib/db/schema";
import { deleteFaqItem } from "../actions";

export const metadata = {
  title: "FAQ · Gravity Lines",
};

export const dynamic = "force-dynamic";

type Search = { edit?: string };

async function safeList(tenantId: string) {
  try {
    return await db
      .select()
      .from(faqItems)
      .where(eq(faqItems.tenantId, tenantId))
      .orderBy(asc(faqItems.tag), asc(faqItems.sortIndex), asc(faqItems.createdAt));
  } catch (err) {
    console.warn("[admin/faq] list failed", err);
    return [];
  }
}

const TAG_LABEL: Record<string, string> = {
  general: "Home",
  services: "Services",
  contact: "Contact",
  billing: "Billing",
};

export default async function FaqAdminPage({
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
        .from(faqItems)
        .where(and(eq(faqItems.id, edit), eq(faqItems.tenantId, tenant.id)))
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
        title="FAQ"
        description="Questions shown on the home, services, and contact pages. Empty list falls back to built-in defaults."
      />
      <div className="grid gap-6 p-4 lg:p-8">
        <FormShell
          title={editing ? "Edit FAQ item" : "Add an FAQ item"}
          description={
            editing
              ? "Editing this question. Changes go live immediately."
              : "Pick a page tag to control where this item appears."
          }
        >
          <FaqForm key={editing?.id ?? "new"} defaults={editing ?? undefined} />
        </FormShell>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">All FAQ items</CardTitle>
            <CardDescription>
              {rows.length === 0
                ? "No FAQ items yet — the public pages show built-in dummy data."
                : `${rows.length} total. Grouped by page tag.`}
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
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full border border-neutral-200 bg-neutral-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-neutral-600">
                          {TAG_LABEL[r.tag] ?? r.tag}
                        </span>
                        <span className="font-medium text-neutral-900">{r.question}</span>
                        {!r.isPublished ? (
                          <span className="rounded-full border border-neutral-200 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                            Hidden
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1 line-clamp-2 text-sm text-neutral-600">{r.answer}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Link
                        href={{
                          pathname: "/admin/marketing/faq",
                          query: { edit: r.id },
                        }}
                        className="inline-flex h-8 items-center gap-1 rounded-md border border-neutral-200 bg-white px-2 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-50"
                      >
                        <Pencil className="h-3 w-3" aria-hidden />
                        Edit
                      </Link>
                      <DeleteButton
                        label={r.question.slice(0, 60)}
                        action={deleteFaqItem.bind(null, r.id)}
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
