import Link from "next/link";
import { notFound } from "next/navigation";
import { format } from "date-fns";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatBDT } from "@/lib/currency";
import { prisma } from "@/lib/prisma";
import { formatPaymentMethod, formatPaymentStatus, formatOrderStatus, getPaymentStatusVariant, getOrderStatusVariant } from "@/lib/status";

type OrderConfirmationProps = {
  params: Promise<{ orderNo: string }>;
};

export default async function OrderConfirmationPage({ params }: OrderConfirmationProps) {
  const { orderNo } = await params;

  const order = await prisma.order.findUnique({
    where: {
      orderNo,
    },
    include: {
      items: {
        include: {
          product: true,
        },
      },
      shippingAddress: true,
    },
  });

  if (!order) notFound();

  return (
    <Card className="mx-auto max-w-2xl">
      <CardHeader>
        <CardTitle>Order Confirmed</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">Order No: {order.orderNo}</p>
          <Badge variant={getOrderStatusVariant(order.status)}>{formatOrderStatus(order.status)}</Badge>
          <Badge variant={getPaymentStatusVariant(order.paymentStatus)}>{formatPaymentStatus(order.paymentStatus)}</Badge>
        </div>
        <div className="grid gap-3 rounded-2xl border border-slate-200 p-4 text-sm dark:border-slate-800 sm:grid-cols-2">
          <div>
            <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Payment Method</p>
            <p className="mt-1 font-medium text-slate-950 dark:text-white">{formatPaymentMethod(order.paymentMethod)}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Placed On</p>
            <p className="mt-1 font-medium text-slate-950 dark:text-white">{format(order.placedAt, "dd MMM yyyy, hh:mm a")}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Transaction Reference</p>
            <p className="mt-1 font-medium text-slate-950 dark:text-white">{order.paymentReference ?? "Not submitted"}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Payment Proof</p>
            {order.paymentProofUrl ? (
              <Link href={order.paymentProofUrl} className="mt-1 inline-block font-medium text-emerald-700 dark:text-emerald-300">
                View uploaded proof
              </Link>
            ) : (
              <p className="mt-1 font-medium text-slate-950 dark:text-white">No file uploaded</p>
            )}
          </div>
          {order.shippingAddress ? (
            <div className="sm:col-span-2">
              <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Delivery Address</p>
              <p className="mt-1 font-medium text-slate-950 dark:text-white">
                {order.shippingAddress.addressLine1}
                {order.shippingAddress.addressLine2 ? `, ${order.shippingAddress.addressLine2}` : ""}
              </p>
              <p className="text-slate-600 dark:text-slate-300">
                {order.shippingAddress.area}, {order.shippingAddress.district}
                {order.shippingAddress.postalCode ? ` ${order.shippingAddress.postalCode}` : ""}
              </p>
            </div>
          ) : null}
        </div>
        <div className="space-y-2">
          {order.items.map((item) => (
            <div key={item.id} className="flex justify-between rounded-md border border-slate-200 p-2 text-sm dark:border-slate-800">
              <span>
                {item.product.name} × {item.quantity}
              </span>
              <span>{formatBDT(item.lineTotal.toString())}</span>
            </div>
          ))}
        </div>
        <div className="flex justify-between border-t border-slate-200 pt-3 font-semibold dark:border-slate-700">
          <span>Order Total</span>
          <span>{formatBDT(order.total.toString())}</span>
        </div>
        {order.paymentProofNote ? (
          <div className="rounded-2xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-900 dark:border-sky-900/50 dark:bg-sky-950/30 dark:text-sky-100">
            Proof note: {order.paymentProofNote}
          </div>
        ) : null}
        <div className="flex gap-3">
          <Button asChild variant="secondary">
            <Link href="/account/orders">View Orders</Link>
          </Button>
          <Button asChild>
            <Link href="/search">Continue Shopping</Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
