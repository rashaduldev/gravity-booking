"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/utils/money";
import type { GuestInput } from "@/lib/validation/booking";
import type { AcceptedPolicyRef, SelectedSlot } from "./widget";

type ApiResponse =
  | {
      success: true;
      bookingReference: string;
      paymentUrl: string;
      totalAmount: string;
      currency: string;
    }
  | { success: false; error: string; code?: string };

export function StepPayment({
  tenantSlug,
  slot,
  guest,
  partySize,
  notes,
  accepted,
  currency,
  bookingReference,
  paymentRedirectUrl,
  onBack,
  onResolved,
}: {
  tenantSlug: string;
  slot: SelectedSlot;
  guest: GuestInput;
  partySize: number;
  notes?: string;
  accepted: AcceptedPolicyRef[];
  currency: string;
  bookingReference?: string;
  paymentRedirectUrl?: string;
  onBack: () => void;
  onResolved: (result: { bookingReference: string; paymentRedirectUrl?: string }) => void;
}) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Auto-redirect once we have an approval URL, but only on the first
  // resolution — avoids re-bouncing the user if they navigate back.
  const redirected = useRef(false);
  useEffect(() => {
    if (paymentRedirectUrl && !redirected.current) {
      redirected.current = true;
      window.location.href = paymentRedirectUrl;
    }
  }, [paymentRedirectUrl]);

  const total = (Number(slot.price) * partySize).toFixed(2);

  const handleConfirm = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/public/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          tenantSlug,
          resourceId: slot.resourceId,
          date: slot.date,
          partySize,
          guest,
          notes,
          acceptedPolicies: accepted,
        }),
      });

      const body = (await res.json().catch(() => null)) as ApiResponse | null;
      if (!body) {
        throw new Error(`Booking failed (HTTP ${res.status})`);
      }
      if (!body.success) {
        throw new Error(body.error || "Booking failed. Please try again.");
      }

      onResolved({
        bookingReference: body.bookingReference,
        paymentRedirectUrl: body.paymentUrl,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to start payment");
      setSubmitting(false);
    }
  };

  if (bookingReference) {
    return (
      <section className="flex flex-col gap-4">
        <header>
          <h2 className="text-base font-semibold">Booking confirmed</h2>
          <p className="text-sm text-neutral-500">
            Reference <span className="font-mono">{bookingReference}</span>. A confirmation
            has been emailed to {guest.email}.
          </p>
        </header>
        {paymentRedirectUrl && (
          <>
            <p className="text-sm text-neutral-700">
              Redirecting you to PayPal to complete payment…
            </p>
            <a
              href={paymentRedirectUrl}
              className="inline-flex items-center justify-center rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800"
            >
              Continue to payment
            </a>
          </>
        )}
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-4">
      <header className="flex flex-col gap-1">
        <h2 className="text-base font-semibold">Review and pay</h2>
        <p className="text-sm text-neutral-500">
          Confirm the details below. We will redirect you to PayPal to complete payment.
        </p>
      </header>

      <dl className="grid grid-cols-3 gap-x-3 gap-y-2 rounded-md border border-neutral-200 bg-neutral-50 p-3 text-sm">
        <SummaryRow label="Date" value={slot.date} />
        <SummaryRow label="Guest" value={`${guest.name} (${guest.email})`} />
        {guest.phone && <SummaryRow label="Phone" value={guest.phone} />}
        <SummaryRow label="Party size" value={String(partySize)} />
        <SummaryRow label="Unit price" value={formatMoney(slot.price, currency)} />
        <SummaryRow
          label="Total"
          value={<strong>{formatMoney(total, currency)}</strong>}
        />
        <SummaryRow label="Policies" value={`${accepted.length} accepted`} />
        {notes && <SummaryRow label="Notes" value={notes} />}
      </dl>

      {error && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <footer className="flex items-center justify-between pt-2">
        <Button type="button" variant="ghost" onClick={onBack} disabled={submitting}>
          Back
        </Button>
        <Button type="button" onClick={handleConfirm} disabled={submitting}>
          {submitting ? "Working…" : "Confirm & pay"}
        </Button>
      </footer>
    </section>
  );
}

function SummaryRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <>
      <dt className="col-span-1 text-xs uppercase tracking-wide text-neutral-500">
        {label}
      </dt>
      <dd className="col-span-2 text-sm text-neutral-900">{value}</dd>
    </>
  );
}
