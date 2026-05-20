import { format } from "date-fns";

import { auth } from "@/auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { prisma } from "@/lib/prisma";

export const metadata = {
  title: "Profile",
};

export default async function AccountProfilePage() {
  const session = await auth();

  if (!session?.user?.id) {
    return <EmptyState title="Login required" description="Please login to view your profile." />;
  }

  const [user, orderCount, addressCount, wishlistCount] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.user.id },
    }),
    prisma.order.count({
      where: { customerId: session.user.id },
    }),
    prisma.address.count({
      where: { userId: session.user.id },
    }),
    prisma.wishlistItem.count({
      where: { userId: session.user.id },
    }),
  ]);

  if (!user) {
    return <EmptyState title="Profile unavailable" description="Your customer profile could not be loaded." />;
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>My Profile</CardTitle>
          <CardDescription>Customer identity, contact channel, and account summary.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Full Name</p>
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
            <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Joined</p>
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
            <CardDescription>Orders</CardDescription>
            <CardTitle className="text-3xl">{orderCount}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Addresses</CardDescription>
            <CardTitle className="text-3xl">{addressCount}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Wishlist Items</CardDescription>
            <CardTitle className="text-3xl">{wishlistCount}</CardTitle>
          </CardHeader>
        </Card>
      </div>
    </div>
  );
}
