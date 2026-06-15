import { PageHeader } from "@/components/admin/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = {
  title: "Bookings · Gravity Lines",
};

export default function BookingsPage() {
  return (
    <>
      <PageHeader
        title="Bookings"
        description="Browse, filter, and manage every reservation across resources."
      />
      <div className="p-4 lg:p-8">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Reservations</CardTitle>
            <CardDescription>
              Phase 3 wires this to a real data table backed by the bookings query
              helpers.
            </CardDescription>
          </CardHeader>
          <CardContent className="h-64 rounded-b-xl border-t border-dashed border-neutral-200 bg-neutral-50/60" />
        </Card>
      </div>
    </>
  );
}
