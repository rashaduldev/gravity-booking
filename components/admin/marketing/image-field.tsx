"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { Loader2, Upload, X } from "lucide-react";

type Props = {
  /** Name of the hidden input the server action reads. */
  name: string;
  label: string;
  defaultValue?: string | null;
  hint?: string;
};

/**
 * Pure client component. Uploads a file to /api/admin/uploads, then writes the
 * returned URL into a hidden input the surrounding server-action form picks up
 * on submit. No state escapes this component.
 */
export function ImageField({ name, label, defaultValue, hint }: Props) {
  const [url, setUrl] = useState<string | null>(defaultValue ?? null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File) {
    setBusy(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.set("file", file);
      const res = await fetch("/api/admin/uploads", { method: "POST", body: fd });
      const body = (await res.json().catch(() => null)) as { url?: string; error?: string } | null;
      if (!res.ok || !body?.url) {
        throw new Error(body?.error || `Upload failed (${res.status})`);
      }
      setUrl(body.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-2">
      <label className="text-sm font-medium text-neutral-900">{label}</label>
      <input type="hidden" name={name} value={url ?? ""} />

      <div className="flex items-start gap-4">
        <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-dashed border-neutral-300 bg-neutral-50">
          {url ? (
            <Image
              src={url}
              alt="Preview"
              fill
              className="object-cover"
              unoptimized
              sizes="80px"
            />
          ) : (
            <span className="text-[10px] uppercase tracking-wider text-neutral-400">
              No image
            </span>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={busy}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-neutral-300 bg-white px-3 text-sm font-medium text-neutral-900 shadow-sm transition-colors hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
              ) : (
                <Upload className="h-3.5 w-3.5" aria-hidden />
              )}
              {url ? "Replace" : "Upload"}
            </button>
            {url ? (
              <button
                type="button"
                onClick={() => setUrl(null)}
                className="inline-flex h-9 items-center gap-1.5 rounded-md border border-transparent px-2 text-sm font-medium text-neutral-600 transition-colors hover:bg-neutral-50 hover:text-neutral-900"
              >
                <X className="h-3.5 w-3.5" aria-hidden />
                Remove
              </button>
            ) : null}
          </div>
          {hint ? <p className="text-xs text-neutral-500">{hint}</p> : null}
          {error ? <p className="text-xs text-red-600">{error}</p> : null}
        </div>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFile(f);
          e.target.value = "";
        }}
      />
    </div>
  );
}
