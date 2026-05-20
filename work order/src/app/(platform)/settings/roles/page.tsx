import { requirePermission } from "@/auth/access";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { listRoles } from "@/server/app-data";

export default async function RolesSettingsPage() {
  await requirePermission("roles.manage");
  const roles = listRoles();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Role and Permission Design"
        description="System roles mapped to permission bundles in the RBAC catalog and Prisma seed."
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {roles.map((role) => (
          <Card key={role.id}>
            <CardHeader>
              <CardTitle>{role.id.replaceAll("_", " ")}</CardTitle>
              <CardDescription>{role.users} seeded user(s)</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">{role.description}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
