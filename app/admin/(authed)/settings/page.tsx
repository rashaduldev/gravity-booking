import { PageHeader } from "@/components/admin/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = {
  title: "Settings · Gravity Lines",
};

export default function SettingsPage() {
  return (
    <>
      <PageHeader
        title="Settings"
        description="Workspace details, dynamic policies, and integration credentials."
      />
      <div className="p-4 lg:p-8">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Policies</CardTitle>
              <CardDescription>
                Versioned terms, cancellation, refund, and privacy policies shown
                to guests at checkout.
              </CardDescription>
            </CardHeader>
            <CardContent className="h-40 rounded-b-xl border-t border-dashed border-neutral-200 bg-neutral-50/60" />
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Tenant</CardTitle>
              <CardDescription>
                Workspace name, timezone, currency, and embed origin allowlist.
              </CardDescription>
            </CardHeader>
            <CardContent className="h-40 rounded-b-xl border-t border-dashed border-neutral-200 bg-neutral-50/60" />
          </Card>
        </div>
      </div>
    </>
  );
}
