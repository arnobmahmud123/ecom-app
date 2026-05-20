import { requirePermission } from "@/auth/access";
import { DataTable } from "@/components/shared/data-table";
import { PageHeader } from "@/components/shared/page-header";
import { listUsers } from "@/server/app-data";

export default async function UsersSettingsPage() {
  await requirePermission("users.manage");
  const users = listUsers();

  return (
    <div className="space-y-6">
      <PageHeader
        title="User Management"
        description="Seeded user directory with internal roles and contractor access."
      />

      <DataTable
        rows={users}
        mobileTitle={(row) => row.name}
        columns={[
          {
            key: "name",
            label: "User",
            render: (row) => (
              <div>
                <p className="font-medium">{row.name}</p>
                <p className="text-xs text-muted-foreground">{row.email}</p>
              </div>
            )
          },
          {
            key: "roles",
            label: "Roles",
            render: (row) => <span>{row.roleLabel}</span>
          }
        ]}
      />
    </div>
  );
}
