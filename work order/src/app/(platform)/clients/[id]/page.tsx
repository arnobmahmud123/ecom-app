import { notFound } from "next/navigation";

import { requirePermission } from "@/auth/access";
import { DataTable } from "@/components/shared/data-table";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getClientById } from "@/server/app-data";

export default async function ClientDetailPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  await requirePermission("clients.view");
  const { id } = await params;
  const client = getClientById(id);

  if (!client) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={client.name}
        description={`Client code ${client.code}. Detailed sample view for rule sets, due dates, and related work orders.`}
      />

      <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
        <Card>
          <CardHeader>
            <CardTitle>Business rules</CardTitle>
            <CardDescription>Client-specific workflow overrides modeled in Prisma.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {client.rules.map((rule) => (
              <div key={rule.id} className="rounded-2xl border border-border/70 bg-white/70 p-4">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-medium">{rule.name}</h3>
                  <StatusBadge value={rule.ruleType} />
                </div>
                <p className="mt-2 text-sm text-muted-foreground">{rule.description}</p>
                <pre className="mt-3 overflow-x-auto rounded-xl bg-muted/60 p-3 text-xs">{JSON.stringify(rule.config, null, 2)}</pre>
              </div>
            ))}
          </CardContent>
        </Card>

        <DataTable
          rows={client.workOrders}
          mobileTitle={(row) => row.orderNumber}
          columns={[
            {
              key: "order",
              label: "Order",
              render: (row) => <span className="font-medium">{row.orderNumber}</span>
            },
            {
              key: "serviceType",
              label: "Service",
              render: (row) => <span>{row.serviceType.replaceAll("_", " ")}</span>
            },
            {
              key: "priority",
              label: "Priority",
              render: (row) => <StatusBadge value={row.priority} />
            },
            {
              key: "status",
              label: "Status",
              render: (row) => <StatusBadge value={row.status} />
            }
          ]}
        />
      </div>
    </div>
  );
}
