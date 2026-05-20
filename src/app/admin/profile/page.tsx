import { format } from "date-fns";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { canAccessAdmin } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";

export const metadata = {
  title: "Admin Profile",
};

export default async function AdminProfilePage() {
  const session = await auth();

  if (!session?.user?.id || !canAccessAdmin(session.user.role)) {
    redirect("/login");
  }

  const [user, orderCount, productCount, customerCount] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.user.id },
    }),
    prisma.order.count(),
    prisma.product.count(),
    prisma.user.count({
      where: { role: "CUSTOMER" },
    }),
  ]);

  if (!user) {
    redirect("/admin");
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Admin Profile</CardTitle>
          <CardDescription>Account identity and operational access details.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Name</p>
            <p className="mt-1 text-lg font-semibold text-slate-950 dark:text-white">{user.name}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Role</p>
            <p className="mt-1 text-lg font-semibold text-slate-950 dark:text-white">{user.role}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Email</p>
            <p className="mt-1 text-slate-950 dark:text-white">{user.email ?? "Not added"}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Phone</p>
            <p className="mt-1 text-slate-950 dark:text-white">{user.phone ?? "Not added"}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Created</p>
            <p className="mt-1 text-slate-950 dark:text-white">{format(user.createdAt, "dd MMM yyyy")}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Status</p>
            <p className="mt-1 text-slate-950 dark:text-white">{user.isActive ? "Active" : "Inactive"}</p>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Orders</CardDescription>
            <CardTitle className="text-3xl">{orderCount}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Catalog Products</CardDescription>
            <CardTitle className="text-3xl">{productCount}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Customers</CardDescription>
            <CardTitle className="text-3xl">{customerCount}</CardTitle>
          </CardHeader>
        </Card>
      </div>
    </div>
  );
}
