import { requirePermission, requireSession } from "@/auth/access";
import { DataTable } from "@/components/shared/data-table";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { listWorkOrders } from "@/server/app-data";

export default async function ContractorPortalWorkOrdersPage() {
  await requirePermission("portal.work-orders.view");
  const session = await requireSession();
  const contractorOrders = listWorkOrders().filter((order) => order.currentContractorId === session.user.contractorId);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Assigned Work Orders"
        description="Mobile-friendly contractor work order list with priority, due state, and photo submission readiness."
      />

      <DataTable
        rows={contractorOrders}
        mobileTitle={(row) => row.orderNumber}
        columns={[
          {
            key: "order",
            label: "Order",
            render: (row) => <span className="font-medium">{row.orderNumber}</span>
          },
          {
            key: "service",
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
  );
}
