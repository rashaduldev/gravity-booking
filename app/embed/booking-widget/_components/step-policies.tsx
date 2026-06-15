"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import type { AcceptedPolicyRef, PolicySummary } from "./widget";

export function StepPolicies({
  policies,
  initial,
  onBack,
  onAccepted,
}: {
  policies: PolicySummary[];
  initial: AcceptedPolicyRef[];
  onBack: () => void;
  onAccepted: (accepted: AcceptedPolicyRef[]) => void;
}) {
  const initialIds = useMemo(() => new Set(initial.map((p) => p.policyId)), [initial]);
  const [checked, setChecked] = useState<Set<string>>(initialIds);

  const requiredCount = policies.length;
  const allChecked = requiredCount > 0 && checked.size === requiredCount;

  const toggle = (policyId: string) =>
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(policyId)) next.delete(policyId);
      else next.add(policyId);
      return next;
    });

  if (policies.length === 0) {
    return (
      <section className="flex flex-col gap-4">
        <p className="text-sm text-neutral-600">
          This tenant has not published policies yet. You can continue without acceptance.
        </p>
        <footer className="flex items-center justify-between">
          <Button type="button" variant="ghost" onClick={onBack}>
            Back
          </Button>
          <Button type="button" onClick={() => onAccepted([])}>
            Continue
          </Button>
        </footer>
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-4">
      <header className="flex flex-col gap-1">
        <h2 className="text-base font-semibold">Review and accept</h2>
        <p className="text-sm text-neutral-500">
          Tick each policy to confirm you have read it. A versioned snapshot is saved
          to your booking record.
        </p>
      </header>

      <ul className="flex flex-col gap-3">
        {policies.map((policy) => {
          const id = `policy-${policy.id}`;
          const isChecked = checked.has(policy.id);
          return (
            <li
              key={policy.id}
              className="flex flex-col gap-2 rounded-md border border-neutral-200 p-3"
            >
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-sm font-semibold capitalize">
                  {policy.title} <span className="text-neutral-400">v{policy.version}</span>
                </h3>
                <span className="text-[11px] uppercase tracking-wide text-neutral-500">
                  {policy.kind}
                </span>
              </div>
              <pre className="max-h-32 overflow-y-auto whitespace-pre-wrap rounded bg-neutral-50 p-2 text-xs leading-relaxed text-neutral-700">
                {policy.bodyMarkdown}
              </pre>
              <label htmlFor={id} className="flex items-center gap-2 text-sm">
                <input
                  id={id}
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => toggle(policy.id)}
                  className="size-4 rounded border-neutral-300"
                />
                I have read and accept this policy.
              </label>
            </li>
          );
        })}
      </ul>

      <footer className="flex items-center justify-between">
        <Button type="button" variant="ghost" onClick={onBack}>
          Back
        </Button>
        <Button
          type="button"
          disabled={!allChecked}
          onClick={() =>
            onAccepted(
              policies
                .filter((p) => checked.has(p.id))
                .map((p) => ({ policyId: p.id, version: p.version })),
            )
          }
        >
          Continue
        </Button>
      </footer>
    </section>
  );
}
