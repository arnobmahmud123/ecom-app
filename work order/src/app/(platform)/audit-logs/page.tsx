import { requirePermission } from "@/auth/access";
import { DataTable } from "@/components/shared/data-table";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { listAuditLogsForView } from "@/server/audit-logs";

export default async function AuditLogsPage() {
  await requirePermission("audit.view");
  const logs = await listAuditLogsForView();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit Logs"
        description="Entity-level audit scaffold for operational, accounting, and access-related events."
      />

      <DataTable
        rows={logs}
        mobileTitle={(row) => row.summary}
        columns={[
          {
            key: "summary",
            label: "Summary",
            render: (row) => <span className="font-medium">{row.summary}</span>
          },
          {
            key: "actor",
            label: "Actor",
            render: (row) => <span>{row.actorName}</span>
          },
          {
            key: "entity",
            label: "Entity",
            render: (row) => <span>{row.entityType}</span>
          },
          {
            key: "order",
            label: "Order",
            render: (row) => <span>{row.orderNumber}</span>
          },
          {
            key: "action",
            label: "Action",
            render: (row) => <StatusBadge value={row.action} />
          },
          {
            key: "createdAt",
            label: "Created",
            render: (row) => <span>{new Date(row.createdAt).toLocaleString()}</span>
          }
        ]}
      />
    </div>
  );
}
