import Link from "next/link";

import { requirePermission } from "@/auth/access";
import { PageHeader } from "@/components/shared/page-header";
import { DataTable } from "@/components/shared/data-table";
import { FilterBar } from "@/components/shared/filter-bar";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { ClientForm } from "@/features/clients/client-form";
import { listClients } from "@/server/app-data";

export default async function ClientsPage() {
  await requirePermission("clients.view");
  const clients = listClients();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Client Management"
        description="Portfolio clients, client-specific business rules, QC policies, and due-date defaults."
        actions={
          <Button asChild variant="outline">
            <Link href="/settings/users">Manage client users</Link>
          </Button>
        }
      />

      <FilterBar
        sections={[
          { label: "Sample client rules", options: ["Photo requirement", "Bid threshold", "Rush SLA", "Preferred vendor auto-assign"] },
          { label: "Operational views", options: ["Active", "Requires QC", "High volume"] }
        ]}
      />

      <div className="grid gap-6 xl:grid-cols-[1.3fr_0.7fr]">
        <DataTable
          rows={clients}
          mobileTitle={(row) => row.name}
          columns={[
            {
              key: "name",
              label: "Client",
              render: (row) => (
                <div>
                  <Link href={`/clients/${row.id}`} className="font-medium hover:underline">
                    {row.name}
                  </Link>
                  <p className="text-xs text-muted-foreground">{row.code}</p>
                </div>
              )
            },
            {
              key: "status",
              label: "Status",
              render: (row) => <StatusBadge value={row.status} />
            },
            {
              key: "rules",
              label: "Rules",
              render: (row) => <span>{row.rules.length}</span>
            },
            {
              key: "activeOrders",
              label: "Active orders",
              render: (row) => <span>{row.activeOrders}</span>
            },
            {
              key: "dueDays",
              label: "Default SLA",
              render: (row) => <span>{row.defaultDueDays} days</span>
            }
          ]}
        />
        <ClientForm />
      </div>
    </div>
  );
}
