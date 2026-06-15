import { Breadcrumbs } from "./breadcrumbs";
import { MobileNav } from "./mobile-nav";
import { UserMenu } from "./user-menu";
import { Separator } from "@/components/ui/separator";

type Props = {
  tenantName: string;
  user: { name: string; email: string; role: string };
};

/**
 * Sticky top bar. RSC shell hosts client islands (MobileNav, Breadcrumbs,
 * UserMenu) — each is its own atomic component so server work isn't pulled
 * into the client bundle.
 */
export function Topbar({ tenantName, user }: Props) {
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-neutral-200 bg-white/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-white/80 lg:px-6">
      <MobileNav tenantName={tenantName} />
      <Separator orientation="vertical" className="h-6 lg:hidden" />
      <Breadcrumbs />
      <div className="ml-auto flex items-center gap-3">
        <UserMenu name={user.name} email={user.email} role={user.role} />
      </div>
    </header>
  );
}
