import { CalendarOff, DollarSign, NotebookText, Users } from "lucide-react";
import { requireAdmin } from "@/lib/auth/guard";
import { PageHeader } from "@/components/admin/page-header";
import { StatCard } from "@/components/admin/stat-card";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = {
  title: "Dashboard · Gravity Lines",
};

export default async function AdminDashboardPage() {
  const { tenant } = await requireAdmin();

  return (
    <>
      <PageHeader
        title="Dashboard"
        description={`Overview for ${tenant.name}. Real metrics land once bookings start flowing.`}
      />

      <div className="p-4 lg:p-8">
        <section
          aria-labelledby="kpis"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          <h2 id="kpis" className="sr-only">
            Key metrics
          </h2>
          <StatCard
            label="Total Bookings"
            value="0"
            hint="Last 30 days"
            trend={{ label: "—", direction: "flat" }}
            Icon={NotebookText}
          />
          <StatCard
            label="Revenue"
            value={`${tenant.currency} 0.00`}
            hint="Last 30 days"
            trend={{ label: "—", direction: "flat" }}
            Icon={DollarSign}
          />
          <StatCard
            label="Active Guests"
            value="0"
            hint="Upcoming check-ins"
            trend={{ label: "—", direction: "flat" }}
            Icon={Users}
          />
          <StatCard
            label="Blocked Days"
            value="0"
            hint="Next 30 days"
            trend={{ label: "—", direction: "flat" }}
            Icon={CalendarOff}
          />
        </section>

        <section className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-base">Recent activity</CardTitle>
              <CardDescription>
                A live feed of bookings, cancellations, and payment events will
                appear here.
              </CardDescription>
            </CardHeader>
            <CardContent className="h-48 rounded-b-xl border-t border-dashed border-neutral-200 bg-neutral-50/60" />
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Today&apos;s schedule</CardTitle>
              <CardDescription>
                Upcoming reservations, ordered by start time.
              </CardDescription>
            </CardHeader>
            <CardContent className="h-48 rounded-b-xl border-t border-dashed border-neutral-200 bg-neutral-50/60" />
          </Card>
        </section>
      </div>
    </>
  );
}
