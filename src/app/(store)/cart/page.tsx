import Link from "next/link";

import { auth } from "@/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { formatBDT } from "@/lib/currency";
import { prisma } from "@/lib/prisma";

export const metadata = {
  title: "Cart",
};

export default async function CartPage() {
  const session = await auth();

  if (!session?.user?.id) {
    return (
      <EmptyState
        title="Please login to view cart"
        description="Your selected medicines are stored in your account cart."
      />
    );
  }

  const cart = await prisma.cart.findUnique({
    where: {
      userId: session.user.id,
    },
    include: {
      items: {
        include: {
          product: true,
        },
      },
    },
  });

  if (!cart?.items.length) {
    return <EmptyState title="Your cart is empty" description="Search and add medicines to proceed with checkout." />;
  }

  const subtotal = cart.items.reduce((acc, item) => acc + Number(item.product.salePrice) * item.quantity, 0);

  return (
    <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
      <Card>
        <CardHeader>
          <CardTitle>Cart Items</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {cart.items.map((item) => (
            <div key={item.id} className="flex items-center justify-between rounded-md border border-slate-200 p-3 dark:border-slate-800">
              <div>
                <p className="font-medium">{item.product.name}</p>
                <p className="text-sm text-slate-500">Qty: {item.quantity}</p>
              </div>
              <p className="font-medium">{formatBDT(Number(item.product.salePrice) * item.quantity)}</p>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Summary</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex justify-between text-sm">
            <span>Subtotal</span>
            <span>{formatBDT(subtotal)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span>Estimated Delivery</span>
            <span>{formatBDT(60)}</span>
          </div>
          <div className="flex justify-between border-t border-slate-200 pt-3 font-semibold dark:border-slate-700">
            <span>Total</span>
            <span>{formatBDT(subtotal + 60)}</span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Checkout supports Cash on Delivery, bKash, Nagad, and bank transfer with payment proof upload.
          </p>
          <Button asChild className="w-full">
            <Link href="/checkout">Proceed to Checkout</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
