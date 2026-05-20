import { requirePermission } from "@/auth/access";
import { DataTable } from "@/components/shared/data-table";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { listNotifications } from "@/server/app-data";

export default async function NotificationsPage() {
  await requirePermission("notifications.view");
  const notifications = listNotifications();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        description="In-app notification queue scaffold backed by BullMQ and Redis in the production architecture."
      />

      <DataTable
        rows={notifications}
        mobileTitle={(row) => row.title}
        columns={[
          {
            key: "title",
            label: "Notification",
            render: (row) => (
              <div>
                <p className="font-medium">{row.title}</p>
                <p className="text-xs text-muted-foreground">{row.body}</p>
              </div>
            )
          },
          {
            key: "user",
            label: "User",
            render: (row) => <span>{row.userName}</span>
          },
          {
            key: "order",
            label: "Order",
            render: (row) => <span>{row.orderNumber}</span>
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
