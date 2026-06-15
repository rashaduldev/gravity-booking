import Link from "next/link";
import { HelpCircle, MessageSquareQuote, Users } from "lucide-react";
import { count, eq } from "drizzle-orm";
import { PageHeader } from "@/components/admin/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireAdmin } from "@/lib/auth/guard";
import { db } from "@/lib/db/client";
import { faqItems, teamMembers, testimonials } from "@/lib/db/schema";

export const metadata = {
  title: "Marketing · Gravity Lines",
};

export const dynamic = "force-dynamic";

async function safeCount(query: Promise<{ value: number }[]>): Promise<number> {
  try {
    const rows = await query;
    return rows[0]?.value ?? 0;
  } catch {
    return 0;
  }
}

export default async function MarketingHubPage() {
  const { tenant } = await requireAdmin();

  const [testimonialsCount, teamCount, faqCount] = await Promise.all([
    safeCount(
      db
        .select({ value: count() })
        .from(testimonials)
        .where(eq(testimonials.tenantId, tenant.id)),
    ),
    safeCount(
      db
        .select({ value: count() })
        .from(teamMembers)
        .where(eq(teamMembers.tenantId, tenant.id)),
    ),
    safeCount(
      db
        .select({ value: count() })
        .from(faqItems)
        .where(eq(faqItems.tenantId, tenant.id)),
    ),
  ]);

  const sections = [
    {
      href: "/admin/marketing/testimonials",
      label: "Testimonials",
      description:
        "Customer quotes shown on the homepage. Add at least three for a balanced row layout.",
      count: testimonialsCount,
      Icon: MessageSquareQuote,
    },
    {
      href: "/admin/marketing/team",
      label: "Team",
      description:
        "People shown on the About page. Upload a photo or fall back to gradient initials.",
      count: teamCount,
      Icon: Users,
    },
    {
      href: "/admin/marketing/faq",
      label: "FAQ",
      description:
        "Questions shown on the home, services and contact pages. Tag each item to control where it appears.",
      count: faqCount,
      Icon: HelpCircle,
    },
  ] as const;

  return (
    <>
      <PageHeader
        title="Marketing content"
        description="Manage the testimonials, team and FAQ that appear on the public site. Empty sections fall back to built-in dummy data."
      />
      <div className="p-4 lg:p-8">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {sections.map((s) => (
            <Link key={s.href} href={s.href} className="group">
              <Card className="h-full transition-shadow group-hover:shadow-md">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-neutral-100 text-neutral-700 transition-colors group-hover:bg-accent group-hover:text-accent-foreground">
                      <s.Icon className="h-5 w-5" aria-hidden />
                    </span>
                    <span className="text-2xl font-semibold tabular-nums text-neutral-900">
                      {s.count}
                    </span>
                  </div>
                  <CardTitle className="mt-3 text-base">{s.label}</CardTitle>
                  <CardDescription>{s.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <span className="text-sm font-medium text-neutral-700 transition-colors group-hover:text-accent">
                    Manage {s.label.toLowerCase()} →
                  </span>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}
