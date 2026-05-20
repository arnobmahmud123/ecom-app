import { auth } from "@/auth";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { prisma } from "@/lib/prisma";

export default async function AccountAddressesPage() {
  const session = await auth();
  if (!session?.user?.id) {
    return <EmptyState title="Login required" description="Please login to manage addresses." />;
  }

  const addresses = await prisma.address.findMany({
    where: {
      userId: session.user.id,
    },
    orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
  });

  if (!addresses.length) {
    return <EmptyState title="No saved addresses" description="Add a delivery address to speed up checkout." />;
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Saved addresses</CardDescription>
            <CardTitle className="text-3xl">{addresses.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Default destinations</CardDescription>
            <CardTitle className="text-3xl">{addresses.filter((address) => address.isDefault).length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Coverage</CardDescription>
            <CardTitle className="text-3xl">{new Set(addresses.map((address) => address.district)).size}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-600 dark:text-slate-300">Districts currently stored for delivery.</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {addresses.map((address) => (
          <Card key={address.id}>
            <CardHeader className="flex flex-row items-start justify-between gap-3">
              <div>
                <CardTitle className="text-base">{address.label}</CardTitle>
                <CardDescription>{address.fullName}</CardDescription>
              </div>
              {address.isDefault ? <Badge variant="secondary">Default</Badge> : null}
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-slate-700 dark:text-slate-200">
              <p>{address.phone}</p>
              <p>
                {address.addressLine1}
                {address.addressLine2 ? `, ${address.addressLine2}` : ""}
              </p>
              <p>
                {address.area}, {address.district}
                {address.postalCode ? ` ${address.postalCode}` : ""}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
