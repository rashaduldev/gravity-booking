"use client";

import { useActionState } from "react";
import { loginAction, type LoginActionState } from "@/lib/actions/admin/auth";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const INITIAL_STATE: LoginActionState = { ok: false };

export function LoginForm({ defaultTenantSlug }: { defaultTenantSlug: string }) {
  const [state, formAction, pending] = useActionState(loginAction, INITIAL_STATE);

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="space-y-1.5 text-center">
        <CardTitle className="text-2xl">Sign in</CardTitle>
        <CardDescription>Gravity Lines admin panel</CardDescription>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="space-y-4" noValidate>
          <Field
            id="tenantSlug"
            label="Workspace"
            placeholder="acme"
            autoComplete="organization"
            defaultValue={defaultTenantSlug}
            error={state.fieldErrors?.tenantSlug}
            required
          />
          <Field
            id="email"
            label="Email"
            type="email"
            autoComplete="username"
            error={state.fieldErrors?.email}
            required
          />
          <Field
            id="password"
            label="Password"
            type="password"
            autoComplete="current-password"
            error={state.fieldErrors?.password}
            required
          />

          {state.formError && (
            <p
              role="alert"
              className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-center text-sm text-red-700"
            >
              {state.formError}
            </p>
          )}

          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? "Signing in…" : "Sign in"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

type FieldProps = {
  id: string;
  label: string;
  error?: string;
} & React.InputHTMLAttributes<HTMLInputElement>;

function Field({ id, label, error, ...inputProps }: FieldProps) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        name={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        {...inputProps}
      />
      {error && (
        <p id={`${id}-error`} className="text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
