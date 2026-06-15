import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { Pencil } from "lucide-react";
import { PageHeader } from "@/components/admin/page-header";
import { DeleteButton } from "@/components/admin/marketing/delete-button";
import { FormShell } from "@/components/admin/marketing/form-shell";
import { TeamForm } from "@/components/admin/marketing/team-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireAdmin } from "@/lib/auth/guard";
import { db } from "@/lib/db/client";
import { teamMembers } from "@/lib/db/schema";
import { deleteTeamMember } from "../actions";

export const metadata = {
  title: "Team · Gravity Lines",
};

export const dynamic = "force-dynamic";

type Search = { edit?: string };

async function safeList(tenantId: string) {
  try {
    return await db
      .select()
      .from(teamMembers)
      .where(eq(teamMembers.tenantId, tenantId))
      .orderBy(asc(teamMembers.sortIndex), asc(teamMembers.createdAt));
  } catch (err) {
    console.warn("[admin/team] list failed", err);
    return [];
  }
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase() ?? "").join("") || "?";
}

export default async function TeamAdminPage({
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
        .from(teamMembers)
        .where(and(eq(teamMembers.id, edit), eq(teamMembers.tenantId, tenant.id)))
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
        title="Team"
        description="People shown on the About page. Empty list falls back to built-in defaults."
      />
      <div className="grid gap-6 p-4 lg:p-8">
        <FormShell
          title={editing ? "Edit team member" : "Add a team member"}
          description={
            editing
              ? `Editing "${editing.name}". Changes go live immediately.`
              : "Add someone to the About page. Lower sort order shows first."
          }
        >
          <TeamForm key={editing?.id ?? "new"} defaults={editing ?? undefined} />
        </FormShell>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">All team members</CardTitle>
            <CardDescription>
              {rows.length === 0
                ? "No team members yet — the About page shows built-in dummy data."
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
                    <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full border border-neutral-200 bg-linear-to-br from-accent to-orange-400 text-white">
                      {r.photoUrl ? (
                        <Image
                          src={r.photoUrl}
                          alt=""
                          fill
                          sizes="48px"
                          className="object-cover"
                          unoptimized
                        />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center text-xs font-semibold">
                          {initials(r.name)}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-neutral-900">{r.name}</span>
                        <span className="text-xs text-neutral-500">{r.role}</span>
                        {!r.isPublished ? (
                          <span className="rounded-full border border-neutral-200 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                            Hidden
                          </span>
                        ) : null}
                      </div>
                      {r.bio ? (
                        <p className="mt-1 line-clamp-2 text-sm text-neutral-600">{r.bio}</p>
                      ) : null}
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Link
                        href={{
                          pathname: "/admin/marketing/team",
                          query: { edit: r.id },
                        }}
                        className="inline-flex h-8 items-center gap-1 rounded-md border border-neutral-200 bg-white px-2 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-50"
                      >
                        <Pencil className="h-3 w-3" aria-hidden />
                        Edit
                      </Link>
                      <DeleteButton
                        label={r.name}
                        action={deleteTeamMember.bind(null, r.id)}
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
