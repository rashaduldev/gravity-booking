"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatMoney } from "@/lib/utils/money";
import type { SelectedSlot } from "./widget";

type ApiDay = {
  date: string;
  status: "available" | "fully_booked" | "blocked";
  capacity: number;
  booked: number;
  remaining: number;
  price: string;
};

type ApiResource = {
  resourceId: string;
  resourceName: string;
  currency: string;
  days: ApiDay[];
};

type ApiResponse = {
  tenant: { slug: string; timezone: string; currency: string };
  range: { from: string; to: string };
  resources: ApiResource[];
};

function isoToday(): string {
  return new Date().toISOString().slice(0, 10);
}

function isoAddDays(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function StepCalendar({
  tenantSlug,
  resourceId,
  currency,
  timezone,
  initial,
  onSelected,
}: {
  tenantSlug: string;
  resourceId?: string;
  currency: string;
  timezone: string;
  initial?: SelectedSlot;
  onSelected: (slot: SelectedSlot) => void;
}) {
  const today = useMemo(() => isoToday(), []);
  const horizonEnd = useMemo(() => isoAddDays(today, 27), [today]);

  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(horizonEnd);
  const [data, setData] = useState<ApiResponse | null>(null);
  const [activeResource, setActiveResource] = useState<string | undefined>(
    resourceId ?? initial?.resourceId,
  );
  const [pendingDate, setPendingDate] = useState<string | undefined>(initial?.date);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    const controller = new AbortController();
    startTransition(async () => {
      const params = new URLSearchParams({ tenantSlug, from, to });
      if (resourceId) params.set("resourceId", resourceId);
      try {
        const r = await fetch(`/api/public/availability?${params.toString()}`, {
          signal: controller.signal,
          headers: { Accept: "application/json" },
        });
        if (!r.ok) {
          const body = (await r.json().catch(() => null)) as { error?: string } | null;
          throw new Error(body?.error ?? `Request failed (${r.status})`);
        }
        const payload = (await r.json()) as ApiResponse;
        setData(payload);
        setError(null);
        if (!activeResource && payload.resources[0]) {
          setActiveResource(payload.resources[0].resourceId);
        }
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Failed to load availability");
      }
    });
    return () => controller.abort();
  }, [tenantSlug, resourceId, from, to, activeResource]);

  const resource = data?.resources.find((r) => r.resourceId === activeResource) ?? data?.resources[0];
  const selectedDay = pendingDate ? resource?.days.find((d) => d.date === pendingDate) : undefined;

  return (
    <section className="flex flex-col gap-4">
      <header className="flex flex-col gap-1">
        <h2 className="text-base font-semibold">Pick a date</h2>
        <p className="text-sm text-neutral-500">
          Times in {timezone}. Prices in {currency}.
        </p>
      </header>

      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-xs font-medium text-neutral-600">
          From
          <input
            type="date"
            value={from}
            min={today}
            onChange={(e) => setFrom(e.target.value)}
            className="rounded-md border border-neutral-300 px-2 py-1.5 text-sm"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium text-neutral-600">
          To
          <input
            type="date"
            value={to}
            min={from}
            onChange={(e) => setTo(e.target.value)}
            className="rounded-md border border-neutral-300 px-2 py-1.5 text-sm"
          />
        </label>
        {data && data.resources.length > 1 && (
          <label className="flex flex-col gap-1 text-xs font-medium text-neutral-600">
            Resource
            <select
              value={activeResource ?? ""}
              onChange={(e) => {
                setActiveResource(e.target.value);
                setPendingDate(undefined);
              }}
              className="rounded-md border border-neutral-300 px-2 py-1.5 text-sm"
            >
              {data.resources.map((r) => (
                <option key={r.resourceId} value={r.resourceId}>
                  {r.resourceName}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {error && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <div
        className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-7"
        aria-busy={isPending}
      >
        {!resource && !isPending && (
          <p className="col-span-full text-sm text-neutral-500">
            No resources available for this tenant.
          </p>
        )}
        {resource?.days.map((day) => {
          const selectable = day.status === "available";
          const isSelected = pendingDate === day.date;
          return (
            <button
              key={day.date}
              type="button"
              disabled={!selectable}
              aria-pressed={isSelected}
              onClick={() => selectable && setPendingDate(day.date)}
              className={cn(
                "flex flex-col items-start gap-1 rounded-md border p-2 text-left text-xs transition-colors",
                "disabled:cursor-not-allowed",
                isSelected
                  ? "border-neutral-900 bg-neutral-900 text-white"
                  : "border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400",
                day.status === "fully_booked" && "bg-neutral-50 text-neutral-400",
                day.status === "blocked" && "bg-neutral-100 text-neutral-400 line-through",
              )}
            >
              <span className="font-medium">{day.date.slice(5)}</span>
              <span className="text-[11px]">
                {day.status === "available" && formatMoney(day.price, resource.currency)}
                {day.status === "fully_booked" && "Full"}
                {day.status === "blocked" && "Closed"}
              </span>
              {day.status === "available" && (
                <span className="text-[10px] text-current opacity-70">
                  {day.remaining} left
                </span>
              )}
            </button>
          );
        })}
      </div>

      <footer className="flex items-center justify-between gap-3 pt-2">
        <p className="text-xs text-neutral-500">
          {selectedDay
            ? `${selectedDay.date} • ${formatMoney(selectedDay.price, resource?.currency ?? currency)}`
            : "Select a date to continue."}
        </p>
        <Button
          type="button"
          disabled={!selectedDay || !resource}
          onClick={() => {
            if (!selectedDay || !resource) return;
            onSelected({
              date: selectedDay.date,
              resourceId: resource.resourceId,
              price: selectedDay.price,
              remaining: selectedDay.remaining,
            });
          }}
        >
          Continue
        </Button>
      </footer>
    </section>
  );
}
