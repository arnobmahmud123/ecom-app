import { format } from "date-fns";
import Link from "next/link";

import { auth } from "@/auth";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { formatBDT } from "@/lib/currency";
import {
  formatOrderStatus,
  formatPaymentMethod,
  formatPaymentStatus,
  getOrderStatusVariant,
  getPaymentStatusVariant,
} from "@/lib/status";
import { prisma } from "@/lib/prisma";

export default async function AccountOrdersPage() {
  const session = await auth();
  if (!session?.user?.id) {
    return <EmptyState title="Login required" description="Please login to view order history." />;
  }

  const orders = await prisma.order.findMany({
    where: {
      customerId: session.user.id,
    },
    include: {
      items: {
        include: {
          product: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  if (!orders.length) {
    return <EmptyState title="No orders yet" description="Your completed and active orders will appear here." />;
  }

  const activeOrders = orders.filter((order) => ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED"].includes(order.status)).length;
  const paidOrders = orders.filter((order) => order.paymentStatus === "PAID").length;
  const totalSpend = orders
    .filter((order) => order.paymentStatus === "PAID")
    .reduce((acc, order) => acc + Number(order.total), 0);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total orders</CardDescription>
            <CardTitle className="text-3xl">{orders.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Active orders</CardDescription>
            <CardTitle className="text-3xl">{activeOrders}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Paid total</CardDescription>
            <CardTitle className="text-3xl">{formatBDT(totalSpend)}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-600 dark:text-slate-300">{paidOrders} paid orders processed so far.</p>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        {orders.map((order) => (
          <Card key={order.id}>
            <CardHeader className="flex flex-row items-start justify-between gap-4">
              <div>
                <CardTitle className="text-base">{order.orderNo}</CardTitle>
                <CardDescription>{format(order.placedAt, "dd MMM yyyy, hh:mm a")}</CardDescription>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge variant={getOrderStatusVariant(order.status)}>{formatOrderStatus(order.status)}</Badge>
                <Badge variant={getPaymentStatusVariant(order.paymentStatus)}>{formatPaymentStatus(order.paymentStatus)}</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid gap-3 rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-800 sm:grid-cols-3">
                <div>
                  <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Method</p>
                  <p className="mt-1 font-medium text-slate-950 dark:text-white">{formatPaymentMethod(order.paymentMethod)}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Reference</p>
                  <p className="mt-1 font-medium text-slate-950 dark:text-white">{order.paymentReference ?? "N/A"}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Proof</p>
                  {order.paymentProofUrl ? (
                    <Link href={order.paymentProofUrl} className="mt-1 inline-block font-medium text-emerald-700 dark:text-emerald-300">
                      View proof
                    </Link>
                  ) : (
                    <p className="mt-1 font-medium text-slate-950 dark:text-white">Not uploaded</p>
                  )}
                </div>
              </div>

              {order.items.map((item) => (
                <div key={item.id} className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-800">
                  <div>
                    <p className="font-medium text-slate-950 dark:text-white">
                      {item.product.name} x {item.quantity}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      {item.product.strength ?? item.product.packSize ?? "Pack details available on product page"}
                    </p>
                  </div>
                  <span className="font-semibold text-slate-950 dark:text-white">{formatBDT(item.lineTotal.toString())}</span>
                </div>
              ))}

              <div className="flex items-center justify-between border-t border-slate-200 pt-3 text-sm dark:border-slate-800">
                <span className="text-slate-600 dark:text-slate-300">{order.items.reduce((acc, item) => acc + item.quantity, 0)} items</span>
                <span className="text-base font-semibold text-slate-950 dark:text-white">
                  Total: {formatBDT(order.total.toString())}
                </span>
              </div>
              {order.paymentProofNote ? (
                <p className="rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-700 dark:bg-slate-900 dark:text-slate-200">
                  {order.paymentProofNote}
                </p>
              ) : null}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
