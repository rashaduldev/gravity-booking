"use client";

import { useActionState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2 } from "lucide-react";
import {
  createTeamMember,
  updateTeamMember,
  type ActionResult,
} from "@/app/admin/(authed)/marketing/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormRow } from "./form-shell";
import { ImageField } from "./image-field";

type Defaults = {
  id?: string;
  name?: string;
  role?: string;
  bio?: string | null;
  photoUrl?: string | null;
  isPublished?: boolean;
  sortIndex?: number;
};

const INITIAL = { ok: true, _pristine: true } as ActionResult & { _pristine?: true };

export function TeamForm({ defaults }: { defaults?: Defaults }) {
  const editing = Boolean(defaults?.id);
  const action = editing
    ? updateTeamMember.bind(null, defaults!.id!)
    : createTeamMember;
  const [state, formAction, pending] = useActionState(action, INITIAL);

  const pristine = "_pristine" in state && state._pristine;
  const showSuccess = state.ok && !pristine && !editing;
  const err = !state.ok ? state : null;
  const fieldErr = err?.fieldErrors ?? {};

  return (
    <form action={formAction} className="grid gap-4" noValidate>
      {showSuccess ? (
        <Banner kind="success" message="Saved." />
      ) : err ? (
        <Banner kind="error" message={err.error} />
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        <FormRow id="name" label="Full name" error={fieldErr.name}>
          <Input
            id="name"
            name="name"
            defaultValue={defaults?.name ?? ""}
            required
            aria-invalid={Boolean(fieldErr.name)}
          />
        </FormRow>
        <FormRow id="role" label="Role" error={fieldErr.role}>
          <Input
            id="role"
            name="role"
            defaultValue={defaults?.role ?? ""}
            required
            aria-invalid={Boolean(fieldErr.role)}
          />
        </FormRow>
      </div>

      <FormRow
        id="bio"
        label="Short bio"
        hint="Optional. 1–3 sentences shown under the photo."
        error={fieldErr.bio}
      >
        <textarea
          id="bio"
          name="bio"
          rows={3}
          defaultValue={defaults?.bio ?? ""}
          aria-invalid={Boolean(fieldErr.bio)}
          className="flex min-h-20 w-full rounded-md border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 focus-visible:ring-offset-1 aria-invalid:border-red-500"
        />
      </FormRow>

      <div className="grid gap-4 md:grid-cols-2">
        <FormRow id="sortIndex" label="Sort order" hint="Lower = shown earlier." error={fieldErr.sortIndex}>
          <Input
            id="sortIndex"
            name="sortIndex"
            type="number"
            min={0}
            defaultValue={defaults?.sortIndex ?? 0}
            aria-invalid={Boolean(fieldErr.sortIndex)}
          />
        </FormRow>
        <FormRow id="isPublished" label="Visibility">
          <label className="flex h-10 items-center gap-2 rounded-md border border-neutral-200 bg-white px-3 text-sm text-neutral-900">
            <input
              id="isPublished"
              name="isPublished"
              type="checkbox"
              defaultChecked={defaults?.isPublished ?? true}
              className="h-4 w-4 rounded border-neutral-300 text-neutral-900 focus:ring-neutral-400"
            />
            Published on About page
          </label>
        </FormRow>
      </div>

      <ImageField
        name="photoUrl"
        label="Photo"
        defaultValue={defaults?.photoUrl ?? null}
        hint="Square works best. Falls back to gradient initials if empty."
      />

      <div className="flex items-center gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
              Saving…
            </>
          ) : editing ? (
            "Update member"
          ) : (
            "Add team member"
          )}
        </Button>
        {editing ? (
          <Button asChild variant="ghost">
            <Link href="/admin/marketing/team">Cancel</Link>
          </Button>
        ) : null}
      </div>
    </form>
  );
}

function Banner({ kind, message }: { kind: "success" | "error"; message: string }) {
  if (kind === "error") {
    return (
      <p
        role="alert"
        className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
      >
        {message}
      </p>
    );
  }
  return (
    <p className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
      {message}
    </p>
  );
}
