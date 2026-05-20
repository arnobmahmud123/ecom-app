import { requirePermission, requireSession } from "@/auth/access";
import { MetricCard } from "@/components/shared/metric-card";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { listWorkOrders } from "@/server/app-data";

export default async function ContractorPortalHomePage() {
  await requirePermission("portal.dashboard.view");
  const session = await requireSession();
  const contractorOrders = listWorkOrders().filter((order) => order.currentContractorId === session.user.contractorId);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Contractor Dashboard"
        description="Responsive contractor-facing portal for assignments, submission readiness, and revision visibility."
      />

      <div className="grid gap-4 md:grid-cols-3">
        <MetricCard label="Assigned orders" value={`${contractorOrders.length}`} />
        <MetricCard label="Needs action" value={`${contractorOrders.filter((order) => ["REVISION_REQUIRED", "REBID_REQUIRED"].includes(order.status)).length}`} />
        <MetricCard label="Ready to submit" value={`${contractorOrders.filter((order) => ["ASSIGNED", "ACCEPTED", "IN_FIELD"].includes(order.status)).length}`} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Field checklist</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-3">
          <Checklist title="Accept assignment" description="Review due date, scope, and routing notes before dispatch." />
          <Checklist title="Upload photos" description="Use the photo module with required categories per client rule set." />
          <Checklist title="Submit work" description="Complete notes, bid changes, and revision responses before QC." />
        </CardContent>
      </Card>
    </div>
  );
}

function Checklist({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-2xl border border-border/80 bg-white/70 p-4">
      <h2 className="font-medium">{title}</h2>
      <p className="mt-2 text-sm text-muted-foreground">{description}</p>
    </div>
  );
}
