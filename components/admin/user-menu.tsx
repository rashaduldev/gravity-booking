"use client";

import { ChevronDown, LogOut } from "lucide-react";
import { logoutAction } from "@/lib/actions/admin/auth";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type Props = {
  name: string;
  email: string;
  role: string;
};

export function UserMenu({ name, email, role }: Props) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Open user menu"
        className="flex items-center gap-2 rounded-full pl-1 pr-2 py-1 text-sm text-neutral-700 transition-colors hover:bg-neutral-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400"
      >
        <span
          aria-hidden
          className="inline-flex size-8 items-center justify-center rounded-full bg-neutral-900 text-xs font-semibold text-white"
        >
          {initials(name || email)}
        </span>
        <span className="hidden truncate text-sm font-medium md:inline">{name}</span>
        <ChevronDown className="hidden size-3.5 text-neutral-500 md:inline" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="flex flex-col gap-0.5 py-2">
          <span className="truncate text-sm font-semibold text-neutral-900">{name}</span>
          <span className="truncate text-xs font-normal text-neutral-500">{email}</span>
          <span className="mt-1 inline-flex w-fit rounded-full bg-neutral-100 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-neutral-700">
            {role}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {/* Sign out is a server action — submit a form so it works without JS too. */}
        <form action={logoutAction}>
          <DropdownMenuItem asChild>
            <button
              type="submit"
              className="flex w-full items-center gap-2 text-left"
            >
              <LogOut className="size-4" aria-hidden />
              <span>Sign out</span>
            </button>
          </DropdownMenuItem>
        </form>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function initials(input: string): string {
  const parts = input
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2);
  if (parts.length === 0) return "?";
  return parts.map((p) => p[0]!.toUpperCase()).join("");
}
