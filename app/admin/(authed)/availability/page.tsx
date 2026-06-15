import { PageHeader } from "@/components/admin/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = {
  title: "Availability · Gravity Lines",
};

export default function AvailabilityPage() {
  return (
    <>
      <PageHeader
        title="Availability"
        description="Recurring weekly rules and one-off blackout dates per resource."
      />
      <div className="p-4 lg:p-8">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Calendar</CardTitle>
            <CardDescription>
              Phase 3 lands the calendar grid driven by `availability_rules`
              and `availability_blocks`.
            </CardDescription>
          </CardHeader>
          <CardContent className="h-64 rounded-b-xl border-t border-dashed border-neutral-200 bg-neutral-50/60" />
        </Card>
      </div>
    </>
  );
}
