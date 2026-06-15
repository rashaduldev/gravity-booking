"use client";

import { useActionState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2 } from "lucide-react";
import {
  createFaqItem,
  updateFaqItem,
  type ActionResult,
} from "@/app/admin/(authed)/marketing/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FAQ_TAG_VALUES } from "@/lib/validation/marketing";
import { FormRow } from "./form-shell";

type Defaults = {
  id?: string;
  question?: string;
  answer?: string;
  tag?: string;
  isPublished?: boolean;
  sortIndex?: number;
};

const INITIAL = { ok: true, _pristine: true } as ActionResult & { _pristine?: true };

export function FaqForm({ defaults }: { defaults?: Defaults }) {
  const editing = Boolean(defaults?.id);
  const action = editing
    ? updateFaqItem.bind(null, defaults!.id!)
    : createFaqItem;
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

      <FormRow id="question" label="Question" error={fieldErr.question}>
        <Input
          id="question"
          name="question"
          defaultValue={defaults?.question ?? ""}
          required
          aria-invalid={Boolean(fieldErr.question)}
        />
      </FormRow>

      <FormRow id="answer" label="Answer" error={fieldErr.answer}>
        <textarea
          id="answer"
          name="answer"
          rows={5}
          required
          defaultValue={defaults?.answer ?? ""}
          aria-invalid={Boolean(fieldErr.answer)}
          className="flex min-h-32 w-full rounded-md border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 focus-visible:ring-offset-1 aria-invalid:border-red-500"
        />
      </FormRow>

      <div className="grid gap-4 md:grid-cols-3">
        <FormRow
          id="tag"
          label="Page tag"
          hint="Controls which page this appears on."
          error={fieldErr.tag}
        >
          <select
            id="tag"
            name="tag"
            defaultValue={defaults?.tag ?? "general"}
            aria-invalid={Boolean(fieldErr.tag)}
            className="flex h-10 w-full rounded-md border border-neutral-200 bg-white px-3 text-sm text-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 focus-visible:ring-offset-1 aria-invalid:border-red-500"
          >
            {FAQ_TAG_VALUES.map((t) => (
              <option key={t} value={t}>
                {tagLabel(t)}
              </option>
            ))}
          </select>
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
            Published
          </label>
        </FormRow>
      </div>

      <div className="flex items-center gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
              Saving…
            </>
          ) : editing ? (
            "Update FAQ"
          ) : (
            "Add FAQ item"
          )}
        </Button>
        {editing ? (
          <Button asChild variant="ghost">
            <Link href="/admin/marketing/faq">Cancel</Link>
          </Button>
        ) : null}
      </div>
    </form>
  );
}

function tagLabel(t: string): string {
  switch (t) {
    case "general":
      return "Home (general)";
    case "services":
      return "Services page";
    case "contact":
      return "Contact page";
    case "billing":
      return "Billing";
    default:
      return t;
  }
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
