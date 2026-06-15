"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { formatMoney } from "@/lib/utils/money";
import { guestSchema, type GuestInput } from "@/lib/validation/booking";
import type { SelectedSlot } from "./widget";

type FieldErrors = Partial<Record<"email" | "name" | "phone" | "partySize", string>>;

export type CheckoutPayload = {
  guest: GuestInput;
  partySize: number;
  notes?: string;
};

export function StepCheckout({
  slot,
  currency,
  initial,
  onBack,
  onSubmitted,
}: {
  slot: SelectedSlot;
  currency: string;
  initial?: CheckoutPayload;
  onBack: () => void;
  onSubmitted: (payload: CheckoutPayload) => void;
}) {
  const [email, setEmail] = useState(initial?.guest.email ?? "");
  const [name, setName] = useState(initial?.guest.name ?? "");
  const [phone, setPhone] = useState(initial?.guest.phone ?? "");
  const [partySize, setPartySize] = useState<number>(initial?.partySize ?? 1);
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [errors, setErrors] = useState<FieldErrors>({});

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fieldErrors: FieldErrors = {};

    if (!Number.isInteger(partySize) || partySize < 1) {
      fieldErrors.partySize = "Must be at least 1";
    }
    if (partySize > slot.remaining) {
      fieldErrors.partySize = `Only ${slot.remaining} spot(s) remaining`;
    }

    const guestParsed = guestSchema.safeParse({
      email,
      name,
      phone: phone.trim() ? phone : undefined,
    });
    if (!guestParsed.success) {
      for (const issue of guestParsed.error.issues) {
        const key = issue.path[0];
        if (key === "email" || key === "name" || key === "phone") {
          fieldErrors[key] ??= issue.message;
        }
      }
    }

    if (Object.keys(fieldErrors).length > 0) {
      setErrors(fieldErrors);
      return;
    }
    setErrors({});
    onSubmitted({
      guest: guestParsed.data!,
      partySize,
      notes: notes.trim() ? notes.trim() : undefined,
    });
  };

  return (
    <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
      <header className="flex flex-col gap-1">
        <h2 className="text-base font-semibold">Your details</h2>
        <p className="text-sm text-neutral-500">
          Booking {slot.date} • {formatMoney(slot.price, currency)} per spot. No account
          required — we email your confirmation.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Full name" id="bw-name" error={errors.name} required>
          <Input
            id="bw-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={Boolean(errors.name)}
            autoComplete="name"
            required
          />
        </Field>

        <Field label="Email" id="bw-email" error={errors.email} required>
          <Input
            id="bw-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(errors.email)}
            autoComplete="email"
            required
          />
        </Field>

        <Field label="Phone (optional)" id="bw-phone" error={errors.phone}>
          <Input
            id="bw-phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            aria-invalid={Boolean(errors.phone)}
            autoComplete="tel"
            inputMode="tel"
          />
        </Field>

        <Field label="Party size" id="bw-party" error={errors.partySize} required>
          <Input
            id="bw-party"
            type="number"
            min={1}
            max={slot.remaining}
            value={partySize}
            onChange={(e) => setPartySize(Number.parseInt(e.target.value, 10) || 1)}
            aria-invalid={Boolean(errors.partySize)}
            required
          />
        </Field>
      </div>

      <Field label="Notes (optional)" id="bw-notes">
        <textarea
          id="bw-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          maxLength={2000}
          className={cn(
            "min-h-[72px] w-full rounded-md border border-neutral-200 bg-white px-3 py-2 text-sm",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400",
          )}
        />
      </Field>

      <footer className="flex items-center justify-between pt-2">
        <Button type="button" variant="ghost" onClick={onBack}>
          Back
        </Button>
        <Button type="submit">Continue to payment</Button>
      </footer>
    </form>
  );
}

function Field({
  id,
  label,
  required,
  error,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>
        {label}
        {required && <span className="ml-0.5 text-red-600">*</span>}
      </Label>
      {children}
      {error && (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
