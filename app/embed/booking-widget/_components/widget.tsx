"use client";

import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import type { GuestInput } from "@/lib/validation/booking";
import { StepCalendar } from "./step-calendar";
import { StepPolicies } from "./step-policies";
import { StepCheckout } from "./step-checkout";
import { StepPayment } from "./step-payment";

export type PolicySummary = {
  id: string;
  kind: string;
  version: number;
  title: string;
  bodyMarkdown: string;
};

export type WidgetProps = {
  tenantSlug: string;
  tenantName: string;
  tenantTimezone: string;
  currency: string;
  resourceId?: string;
  policies: PolicySummary[];
};

export type SelectedSlot = {
  date: string; // YYYY-MM-DD
  resourceId: string;
  price: string;
  remaining: number;
};

export type AcceptedPolicyRef = { policyId: string; version: number };

export type WidgetState = {
  step: 1 | 2 | 3 | 4;
  slot?: SelectedSlot;
  accepted: AcceptedPolicyRef[];
  guest?: GuestInput;
  partySize: number;
  notes?: string;
  bookingReference?: string;
  paymentRedirectUrl?: string;
};

const STEP_LABELS: ReadonlyArray<{ id: 1 | 2 | 3 | 4; label: string }> = [
  { id: 1, label: "Date" },
  { id: 2, label: "Policies" },
  { id: 3, label: "Your details" },
  { id: 4, label: "Payment" },
];

export function BookingWidget(props: WidgetProps) {
  const [state, setState] = useState<WidgetState>({
    step: 1,
    accepted: [],
    partySize: 1,
  });

  const goTo = (step: 1 | 2 | 3 | 4) => setState((s) => ({ ...s, step }));

  const onSlotSelected = (slot: SelectedSlot) =>
    setState((s) => ({ ...s, slot, step: 2 }));

  const onPoliciesAccepted = (accepted: AcceptedPolicyRef[]) =>
    setState((s) => ({ ...s, accepted, step: 3 }));

  const onCheckoutSubmitted = (payload: {
    guest: GuestInput;
    partySize: number;
    notes?: string;
  }) =>
    setState((s) => ({
      ...s,
      guest: payload.guest,
      partySize: payload.partySize,
      notes: payload.notes,
      step: 4,
    }));

  const onPaymentResolved = (result: {
    bookingReference: string;
    paymentRedirectUrl?: string;
  }) =>
    setState((s) => ({
      ...s,
      bookingReference: result.bookingReference,
      paymentRedirectUrl: result.paymentRedirectUrl,
    }));

  const canNavigate = useMemo(
    () => ({
      1: true,
      2: Boolean(state.slot),
      3: Boolean(state.slot) && state.accepted.length > 0,
      4: Boolean(state.slot) && state.accepted.length > 0 && Boolean(state.guest),
    }),
    [state.slot, state.accepted.length, state.guest],
  );

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-2xl flex-col gap-6 p-4 sm:p-6">
      <header className="flex flex-col gap-1">
        <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">
          {props.tenantName}
        </p>
        <h1 className="text-xl font-semibold text-neutral-900">Reserve your spot</h1>
      </header>

      <Stepper current={state.step} canNavigate={canNavigate} onClick={goTo} />

      <main className="rounded-lg border border-neutral-200 bg-white p-4 sm:p-6">
        {state.step === 1 && (
          <StepCalendar
            tenantSlug={props.tenantSlug}
            resourceId={props.resourceId}
            currency={props.currency}
            timezone={props.tenantTimezone}
            initial={state.slot}
            onSelected={onSlotSelected}
          />
        )}

        {state.step === 2 && (
          <StepPolicies
            policies={props.policies}
            initial={state.accepted}
            onBack={() => goTo(1)}
            onAccepted={onPoliciesAccepted}
          />
        )}

        {state.step === 3 && state.slot && (
          <StepCheckout
            slot={state.slot}
            currency={props.currency}
            initial={
              state.guest
                ? { guest: state.guest, partySize: state.partySize, notes: state.notes }
                : undefined
            }
            onBack={() => goTo(2)}
            onSubmitted={onCheckoutSubmitted}
          />
        )}

        {state.step === 4 && state.slot && state.guest && (
          <StepPayment
            tenantSlug={props.tenantSlug}
            slot={state.slot}
            guest={state.guest}
            partySize={state.partySize}
            notes={state.notes}
            accepted={state.accepted}
            currency={props.currency}
            bookingReference={state.bookingReference}
            paymentRedirectUrl={state.paymentRedirectUrl}
            onBack={() => goTo(3)}
            onResolved={onPaymentResolved}
          />
        )}
      </main>
    </div>
  );
}

function Stepper({
  current,
  canNavigate,
  onClick,
}: {
  current: 1 | 2 | 3 | 4;
  canNavigate: Record<1 | 2 | 3 | 4, boolean>;
  onClick: (step: 1 | 2 | 3 | 4) => void;
}) {
  return (
    <ol className="flex items-center gap-2" aria-label="Booking steps">
      {STEP_LABELS.map((step, idx) => {
        const reachable = canNavigate[step.id];
        const isCurrent = step.id === current;
        const isDone = step.id < current;
        return (
          <li key={step.id} className="flex flex-1 items-center gap-2">
            <button
              type="button"
              onClick={() => reachable && onClick(step.id)}
              disabled={!reachable}
              aria-current={isCurrent ? "step" : undefined}
              className={cn(
                "flex items-center gap-2 rounded-md px-2 py-1 text-sm transition-colors",
                "disabled:cursor-not-allowed disabled:opacity-50",
                isCurrent && "font-semibold text-neutral-900",
                !isCurrent && "text-neutral-600 hover:text-neutral-900",
              )}
            >
              <span
                className={cn(
                  "flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-medium",
                  isCurrent && "border-neutral-900 bg-neutral-900 text-white",
                  isDone && "border-neutral-900 bg-white text-neutral-900",
                  !isCurrent && !isDone && "border-neutral-300 bg-white text-neutral-500",
                )}
              >
                {step.id}
              </span>
              <span className="hidden sm:inline">{step.label}</span>
            </button>
            {idx < STEP_LABELS.length - 1 && (
              <span className="h-px flex-1 bg-neutral-200" aria-hidden />
            )}
          </li>
        );
      })}
    </ol>
  );
}
