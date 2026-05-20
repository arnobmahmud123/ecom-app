import Link from "next/link";
import { Activity, BriefcaseBusiness, CircleDollarSign, ShieldCheck } from "lucide-react";

import { requirePermission, requireSession } from "@/auth/access";
import { DataTable } from "@/components/shared/data-table";
import { MetricCard } from "@/components/shared/metric-card";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getOwnerDashboard, getRoleDashboard, listWorkOrders } from "@/server/app-data";
import { formatCurrency } from "@/lib/utils";

export default async function DashboardPage() {
  await requirePermission("dashboard.view");
  const session = await requireSession();
  const primaryRole = session.user.roles[0] ?? "OWNER";
  const ownerView = getOwnerDashboard();
  const roleView = getRoleDashboard(primaryRole);
  const spotlight = ownerView.spotlight;
  const pipeline = [
    { label: "Ready to assign", count: listWorkOrders().filter((item) => item.status === "READY_TO_ASSIGN").length },
    { label: "Assigned / accepted", count: listWorkOrders().filter((item) => ["ASSIGNED", "ACCEPTED", "IN_FIELD"].includes(item.status)).length },
    { label: "QC and revisions", count: listWorkOrders().filter((item) => ["QC_REVIEW", "REBID_REQUIRED", "REVISION_REQUIRED"].includes(item.status)).length },
    { label: "Completed", count: listWorkOrders().filter((item) => item.status === "COMPLETED").length }
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${primaryRole.replaceAll("_", " ")} Dashboard`}
        description="Role-aware operational dashboard scaffold with sample KPIs, workflow queues, and exception monitoring."
        actions={
          <>
            <Button asChild variant="outline">
              <Link href="/work-orders">View work orders</Link>
            </Button>
            <Button asChild>
              <Link href="/notifications">Open notifications</Link>
            </Button>
          </>
        }
      />

      <div className="grid gap-4 xl:grid-cols-4 md:grid-cols-2">
        {ownerView.metrics.map((metric, index) => (
          <MetricCard
            key={metric.label}
            label={metric.label}
            value={metric.value}
            delta={metric.delta}
            icon={
              index === 0 ? <CircleDollarSign className="h-5 w-5" /> : index === 1 ? <BriefcaseBusiness className="h-5 w-5" /> : index === 2 ? <Activity className="h-5 w-5" /> : <ShieldCheck className="h-5 w-5" />
            }
          />
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <Card>
          <CardHeader>
            <CardTitle>{roleView.heading}</CardTitle>
            <CardDescription>Sample role-tuned metrics for the authenticated user.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-3">
            {roleView.metrics.map((metric) => (
              <div key={metric.label} className="rounded-2xl border border-border/80 bg-white/70 p-4">
                <p className="text-sm text-muted-foreground">{metric.label}</p>
                <p className="mt-2 text-2xl font-semibold tracking-tight">{metric.value}</p>
                {metric.delta ? <p className="mt-1 text-xs uppercase tracking-[0.2em] text-muted-foreground">{metric.delta}</p> : null}
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Pipeline health</CardTitle>
            <CardDescription>Quick operational load by stage.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {pipeline.map((item) => (
              <div key={item.label} className="flex items-center justify-between rounded-2xl border border-border/70 bg-white/70 px-4 py-3">
                <p className="text-sm">{item.label}</p>
                <p className="text-xl font-semibold">{item.count}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Executive exception queue</CardTitle>
          <CardDescription>Orders that need rebid, revision, or QC attention before client submission.</CardDescription>
        </CardHeader>
        <CardContent>
          <DataTable
            rows={spotlight}
            mobileTitle={(row) => row.orderNumber}
            columns={[
              {
                key: "order",
                label: "Order",
                render: (row) => (
                  <div>
                    <Link href={`/work-orders/${row.id}`} className="font-medium hover:underline">
                      {row.orderNumber}
                    </Link>
                    <p className="text-xs text-muted-foreground">{row.address1}</p>
                  </div>
                )
              },
              {
                key: "client",
                label: "Client",
                render: (row) => <span>{row.clientId}</span>
              },
              {
                key: "status",
                label: "Status",
                render: (row) => <StatusBadge value={row.status} />
              },
              {
                key: "amount",
                label: "Approved",
                render: (row) => <span>{formatCurrency((row.approvedAmountCents ?? 0) / 100)}</span>
              }
            ]}
          />
        </CardContent>
      </Card>
    </div>
  );
}
