"use client";

import { useActionState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2 } from "lucide-react";
import {
  createTestimonial,
  updateTestimonial,
  type ActionResult,
} from "@/app/admin/(authed)/marketing/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormRow } from "./form-shell";
import { ImageField } from "./image-field";

type Defaults = {
  id?: string;
  authorName?: string;
  authorRole?: string | null;
  quote?: string;
  rating?: number;
  avatarUrl?: string | null;
  isPublished?: boolean;
  sortIndex?: number;
};

// Sentinel — useActionState requires a real value but the form treats this as
// "not yet submitted" so neither success nor error banners flash on first paint.
const INITIAL = { ok: true, _pristine: true } as ActionResult & { _pristine?: true };

export function TestimonialForm({ defaults }: { defaults?: Defaults }) {
  const editing = Boolean(defaults?.id);
  const action = editing
    ? updateTestimonial.bind(null, defaults!.id!)
    : createTestimonial;
  const [state, formAction, pending] = useActionState(action, INITIAL);

  const pristine = "_pristine" in state && state._pristine;
  const showSuccess = state.ok && !pristine && !editing;
  const err = !state.ok ? state : null;
  const fieldErr = err?.fieldErrors ?? {};

  return (
    <form action={formAction} className="grid gap-4" noValidate>
      {showSuccess ? (
        <SuccessBanner message="Saved." />
      ) : err ? (
        <ErrorBanner message={err.error} />
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        <FormRow id="authorName" label="Author name" error={fieldErr.authorName}>
          <Input
            id="authorName"
            name="authorName"
            defaultValue={defaults?.authorName ?? ""}
            required
            aria-invalid={Boolean(fieldErr.authorName)}
          />
        </FormRow>
        <FormRow
          id="authorRole"
          label="Role / company"
          hint="Optional — e.g. 'Founder, Acme'"
          error={fieldErr.authorRole}
        >
          <Input
            id="authorRole"
            name="authorRole"
            defaultValue={defaults?.authorRole ?? ""}
            aria-invalid={Boolean(fieldErr.authorRole)}
          />
        </FormRow>
      </div>

      <FormRow id="quote" label="Quote" error={fieldErr.quote}>
        <textarea
          id="quote"
          name="quote"
          rows={4}
          required
          defaultValue={defaults?.quote ?? ""}
          aria-invalid={Boolean(fieldErr.quote)}
          className="flex min-h-24 w-full rounded-md border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 focus-visible:ring-offset-1 aria-invalid:border-red-500"
        />
      </FormRow>

      <div className="grid gap-4 md:grid-cols-3">
        <FormRow id="rating" label="Rating (1–5)" error={fieldErr.rating}>
          <Input
            id="rating"
            name="rating"
            type="number"
            min={1}
            max={5}
            defaultValue={defaults?.rating ?? 5}
            aria-invalid={Boolean(fieldErr.rating)}
          />
        </FormRow>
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
            Published on site
          </label>
        </FormRow>
      </div>

      <ImageField
        name="avatarUrl"
        label="Author photo"
        defaultValue={defaults?.avatarUrl ?? null}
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
            "Update testimonial"
          ) : (
            "Add testimonial"
          )}
        </Button>
        {editing ? (
          <Button asChild variant="ghost">
            <Link href="/admin/marketing/testimonials">Cancel</Link>
          </Button>
        ) : null}
      </div>
    </form>
  );
}

function ErrorBanner({ message }: { message: string }) {
  return (
    <p
      role="alert"
      className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
    >
      {message}
    </p>
  );
}

function SuccessBanner({ message }: { message: string }) {
  return (
    <p className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
      {message}
    </p>
  );
}
