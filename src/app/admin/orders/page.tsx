import Link from "next/link";
import { format } from "date-fns";

import { PageTitle } from "@/components/admin/page-title";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { formatBDT } from "@/lib/currency";
import { prisma } from "@/lib/prisma";
import {
  formatOrderStatus,
  formatPaymentMethod,
  formatPaymentStatus,
  getOrderStatusVariant,
  getPaymentStatusVariant,
} from "@/lib/status";

export default async function AdminOrdersPage() {
  const orders = await prisma.order.findMany({
    include: {
      customer: true,
      items: {
        include: {
          product: true,
        },
      },
      shippingAddress: true,
    },
    orderBy: {
      createdAt: "desc",
    },
    take: 200,
  });

  const pendingPaymentReview = orders.filter(
    (order) => order.paymentMethod !== "COD" && order.paymentStatus === "PENDING",
  ).length;

  return (
    <div className="space-y-6">
      <PageTitle title="Order Management" subtitle="Review fulfillment, payment method, transaction proof, and customer delivery details." />

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total orders</CardDescription>
            <CardTitle className="text-3xl">{orders.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Pending fulfillment</CardDescription>
            <CardTitle className="text-3xl">
              {orders.filter((order) => ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED"].includes(order.status)).length}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Payment review</CardDescription>
            <CardTitle className="text-3xl">{pendingPaymentReview}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Paid orders</CardDescription>
            <CardTitle className="text-3xl">{orders.filter((order) => order.paymentStatus === "PAID").length}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <div className="space-y-4">
        {orders.length ? (
          orders.map((order) => (
            <Card key={order.id}>
              <CardHeader className="flex flex-row items-start justify-between gap-4">
                <div>
                  <CardTitle className="text-base">{order.orderNo}</CardTitle>
                  <CardDescription>
                    {order.customer.name} • {format(order.placedAt, "dd MMM yyyy, hh:mm a")}
                  </CardDescription>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge variant={getOrderStatusVariant(order.status)}>{formatOrderStatus(order.status)}</Badge>
                  <Badge variant={getPaymentStatusVariant(order.paymentStatus)}>{formatPaymentStatus(order.paymentStatus)}</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-3 lg:grid-cols-[1.2fr_1fr_0.9fr]">
                  <div className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
                    <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Order Items</p>
                    <div className="mt-3 space-y-2">
                      {order.items.map((item) => (
                        <div key={item.id} className="flex items-center justify-between text-sm">
                          <span className="text-slate-700 dark:text-slate-200">
                            {item.product.name} x {item.quantity}
                          </span>
                          <span className="font-medium text-slate-950 dark:text-white">{formatBDT(item.lineTotal.toString())}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
                    <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Payment</p>
                    <div className="mt-3 space-y-2 text-sm">
                      <p className="font-medium text-slate-950 dark:text-white">{formatPaymentMethod(order.paymentMethod)}</p>
                      <p className="text-slate-600 dark:text-slate-300">Reference: {order.paymentReference ?? "Not submitted"}</p>
                      {order.paymentSubmittedAt ? (
                        <p className="text-slate-600 dark:text-slate-300">
                          Submitted: {format(order.paymentSubmittedAt, "dd MMM yyyy, hh:mm a")}
                        </p>
                      ) : null}
                      {order.paymentVerifiedAt ? (
                        <p className="text-slate-600 dark:text-slate-300">
                          Verified: {format(order.paymentVerifiedAt, "dd MMM yyyy, hh:mm a")}
                        </p>
                      ) : null}
                      {order.paymentProofUrl ? (
                        <Link href={order.paymentProofUrl} className="inline-block font-medium text-emerald-700 dark:text-emerald-300">
                          View payment proof
                        </Link>
                      ) : (
                        <p className="text-slate-600 dark:text-slate-300">No proof file uploaded</p>
                      )}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
                    <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Delivery</p>
                    <div className="mt-3 space-y-2 text-sm text-slate-700 dark:text-slate-200">
                      <p>{order.shippingAddress?.fullName ?? order.customer.name}</p>
                      <p>{order.shippingAddress?.phone ?? order.customer.phone ?? "Phone unavailable"}</p>
                      <p>
                        {order.shippingAddress?.addressLine1 ?? "Address unavailable"}
                        {order.shippingAddress?.addressLine2 ? `, ${order.shippingAddress.addressLine2}` : ""}
                      </p>
                      <p>
                        {order.shippingAddress?.area ?? "Area"}, {order.shippingAddress?.district ?? "District"}
                        {order.shippingAddress?.postalCode ? ` ${order.shippingAddress.postalCode}` : ""}
                      </p>
                    </div>
                  </div>
                </div>

                {order.paymentProofNote ? (
                  <div className="rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-700 dark:bg-slate-900/80 dark:text-slate-200">
                    {order.paymentProofNote}
                  </div>
                ) : null}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
                  <div className="text-sm text-slate-600 dark:text-slate-300">
                    {order.items.reduce((acc, item) => acc + item.quantity, 0)} items • {order.currency}
                  </div>
                  <div className="text-lg font-semibold text-slate-950 dark:text-white">{formatBDT(order.total.toString())}</div>
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <EmptyState title="No orders found" description="New orders will appear here as customers complete checkout." />
        )}
      </div>
    </div>
  );
}
