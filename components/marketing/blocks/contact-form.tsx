"use client";
import * as React from "react";

export type ContactFormCopy = {
  fields: {
    name: string;
    email: string;
    phone: string;
    tour: string;
    dates: string;
    datesPlaceholder: string;
    group: string;
    groupPlaceholder: string;
    message: string;
  };
  tourOptions: {
    placeholder: string;
    other: string;
  };
  tours: { value: string; label: string }[];
  submit: string;
  success: string;
};

type ContactFormProps = {
  copy: ContactFormCopy;
};

export function ContactForm({ copy }: ContactFormProps) {
  const [submitted, setSubmitted] = React.useState(false);
  const [pending, setPending] = React.useState(false);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    // Phase 2 wires this to /api/public/contact. For now: optimistic UI.
    setTimeout(() => {
      setPending(false);
      setSubmitted(true);
    }, 400);
  }

  if (submitted) {
    return (
      <div className="rounded-2xl border border-primary/40 bg-primary/10 p-8 text-text">
        <p className="font-display text-2xl">✓</p>
        <p className="mt-2">{copy.success}</p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={copy.fields.name} name="name" required />
        <Field label={copy.fields.email} name="email" type="email" required />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={copy.fields.phone} name="phone" />
        <SelectField
          label={copy.fields.tour}
          name="tour"
          placeholder={copy.tourOptions.placeholder}
          options={[
            ...copy.tours,
            { value: "other", label: copy.tourOptions.other },
          ]}
        />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={copy.fields.dates} name="dates" placeholder={copy.fields.datesPlaceholder} />
        <Field label={copy.fields.group} name="group" placeholder={copy.fields.groupPlaceholder} />
      </div>
      <TextareaField label={copy.fields.message} name="message" />
      <button
        type="submit"
        disabled={pending}
        className="mt-3 inline-flex items-center justify-center h-12 rounded-full bg-primary text-white font-medium hover:bg-primary-hover transition-colors disabled:opacity-60"
      >
        {pending ? "…" : copy.submit}
      </button>
    </form>
  );
}

function Field({
  label,
  name,
  type = "text",
  required,
  placeholder,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="text-xs uppercase tracking-widest text-muted">{label}</span>
      <input
        type={type}
        name={name}
        required={required}
        placeholder={placeholder}
        className="mt-2 w-full h-12 rounded-lg bg-card border border-white/10 px-4 text-text placeholder:text-muted focus:outline-none focus:border-primary"
      />
    </label>
  );
}

function SelectField({
  label,
  name,
  placeholder,
  options,
}: {
  label: string;
  name: string;
  placeholder: string;
  options: { value: string; label: string }[];
}) {
  return (
    <label className="block">
      <span className="text-xs uppercase tracking-widest text-muted">{label}</span>
      <select
        name={name}
        defaultValue=""
        className="mt-2 w-full h-12 rounded-lg bg-card border border-white/10 px-4 text-text focus:outline-none focus:border-primary"
      >
        <option value="" disabled>
          {placeholder}
        </option>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function TextareaField({ label, name }: { label: string; name: string }) {
  return (
    <label className="block">
      <span className="text-xs uppercase tracking-widest text-muted">{label}</span>
      <textarea
        name={name}
        rows={5}
        className="mt-2 w-full rounded-lg bg-card border border-white/10 px-4 py-3 text-text placeholder:text-muted focus:outline-none focus:border-primary"
      />
    </label>
  );
}
