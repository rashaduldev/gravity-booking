"use client";

import { useState } from "react";
import { Hexagon, Menu } from "lucide-react";
import { SidebarNav } from "./sidebar-nav";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

type Props = {
  tenantName: string;
};

export function MobileNav({ tenantName }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        aria-label="Open navigation"
        className="inline-flex h-9 w-9 items-center justify-center rounded-md text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 lg:hidden"
      >
        <Menu className="size-5" aria-hidden />
      </SheetTrigger>
      <SheetContent side="left" className="w-72 p-0">
        <SheetHeader className="border-b border-neutral-200 px-4 py-4 text-left">
          <SheetTitle className="flex items-center gap-2 text-base font-semibold">
            <Hexagon className="size-5 text-neutral-900" aria-hidden />
            <span className="truncate">{tenantName}</span>
          </SheetTitle>
        </SheetHeader>
        <div className="py-3">
          <SidebarNav onNavigate={() => setOpen(false)} />
        </div>
      </SheetContent>
    </Sheet>
  );
}
