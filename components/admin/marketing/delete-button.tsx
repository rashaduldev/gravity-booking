"use client";

import { useState, useTransition } from "react";
import { Loader2, Trash2 } from "lucide-react";

type Props = {
  /** Bound server action — caller does `deleteThing.bind(null, id)`. */
  action: () => Promise<void>;
  /** Short label, e.g. testimonial author name. Shown in the confirm prompt. */
  label: string;
};

/**
 * Tiny client wrapper around a bound server action so the user gets a confirm
 * prompt and a pending spinner. Lives next to the row in the admin list.
 */
export function DeleteButton({ action, label }: Props) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <>
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          if (!window.confirm(`Delete "${label}"? This cannot be undone.`)) return;
          setError(null);
          start(async () => {
            try {
              await action();
            } catch (err) {
              setError(err instanceof Error ? err.message : "Delete failed");
            }
          });
        }}
        className="inline-flex h-8 items-center gap-1 rounded-md border border-neutral-200 bg-white px-2 text-xs font-medium text-red-600 transition-colors hover:border-red-200 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {pending ? (
          <Loader2 className="h-3 w-3 animate-spin" aria-hidden />
        ) : (
          <Trash2 className="h-3 w-3" aria-hidden />
        )}
        Delete
      </button>
      {error ? <span className="text-xs text-red-600">{error}</span> : null}
    </>
  );
}
