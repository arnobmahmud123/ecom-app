import Link from "next/link";
import { format } from "date-fns";
import { ArrowRight, Heart, MapPinned, PackageCheck, ShoppingCart, Stethoscope, WalletCards } from "lucide-react";

import { auth } from "@/auth";
import { ProductCard } from "@/components/store/product-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { formatBDT } from "@/lib/currency";
import { formatOrderStatus, formatPaymentStatus, getOrderStatusVariant } from "@/lib/status";
import { getCustomerDashboardData } from "@/server/queries";
import { getStorefrontLanguage } from "@/server/storefront-language";

export const metadata = {
  title: "My Account",
};

const quickStats = [
  { key: "totalOrders", label: "Orders placed", icon: PackageCheck, tone: "from-emerald-500/15 to-emerald-100" },
  { key: "activeOrders", label: "Active orders", icon: Stethoscope, tone: "from-cyan-500/15 to-cyan-100" },
  { key: "savedAddresses", label: "Saved addresses", icon: MapPinned, tone: "from-amber-500/15 to-amber-100" },
  { key: "wishlistCount", label: "Wishlist items", icon: Heart, tone: "from-rose-500/15 to-rose-100" },
] as const;

export default async function AccountPage() {
  const session = await auth();
  if (!session?.user?.id) {
    return <EmptyState title="Sign in required" description="Login to access account dashboard." />;
  }

  const [dashboard, language] = await Promise.all([getCustomerDashboardData(session.user.id), getStorefrontLanguage()]);

  if (!dashboard) {
    return <EmptyState title="Account not found" description="We could not load your dashboard right now." />;
  }

  const statusMax = Math.max(1, ...dashboard.statusBreakdown.map((item) => item.count));

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-[2rem] border border-slate-200 bg-gradient-to-br from-white via-emerald-50/70 to-cyan-50 px-6 py-6 shadow-sm dark:border-slate-800 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-3">
            <Badge variant="secondary" className="w-fit bg-white/80 text-slate-900 dark:bg-slate-800 dark:text-slate-100">
              Customer Dashboard
            </Badge>
            <div>
              <h1 className="text-3xl font-semibold tracking-tight text-slate-950 dark:text-white">
                Welcome back, {dashboard.customer.name.split(" ")[0]}
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-slate-700 dark:text-slate-300">
                Track prescriptions, monitor fulfillment status, manage delivery addresses, and reorder medicines faster.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 text-sm text-slate-600 dark:text-slate-300">
              <span>Member since {format(dashboard.customer.createdAt, "MMM yyyy")}</span>
              <span>{dashboard.customer.phone ?? dashboard.customer.email ?? "Account verified"}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button asChild className="shadow-sm">
              <Link href="/search">Browse Medicines</Link>
            </Button>
            <Button asChild variant="outline" className="bg-white/80 dark:bg-slate-950/50">
              <Link href="/account/orders">Track Orders</Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {quickStats.map((item) => {
          const Icon = item.icon;
          const value = dashboard.cards[item.key];

          return (
            <Card key={item.key} className="overflow-hidden">
              <CardContent className="p-0">
                <div className={`bg-gradient-to-br ${item.tone} px-5 py-5 dark:from-slate-900 dark:to-slate-900`}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-slate-700 dark:text-slate-300">{item.label}</p>
                      <p className="mt-2 text-3xl font-semibold text-slate-950 dark:text-white">{value}</p>
                    </div>
                    <div className="rounded-2xl bg-white/80 p-3 text-slate-900 shadow-sm dark:bg-slate-800 dark:text-slate-100">
                      <Icon className="h-5 w-5" />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <Card className="border-emerald-200/80 dark:border-emerald-900/60">
          <CardHeader>
            <CardDescription>Paid spend</CardDescription>
            <CardTitle className="text-3xl">{formatBDT(dashboard.cards.totalSpend)}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Total paid medicine orders across your account so far.
            </p>
          </CardContent>
        </Card>

        <Card className="border-cyan-200/80 dark:border-cyan-900/60">
          <CardHeader>
            <CardDescription>Prescription orders</CardDescription>
            <CardTitle className="text-3xl">{dashboard.cards.prescriptionOrders}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Orders that required pharmacist or prescription verification.
            </p>
          </CardContent>
        </Card>

        <Card className="border-amber-200/80 dark:border-amber-900/60">
          <CardHeader>
            <CardDescription>Reviews written</CardDescription>
            <CardTitle className="text-3xl">{dashboard.cards.reviewsWritten}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Share more product feedback to help other customers choose safely.
            </p>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.45fr_1fr]">
        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-4">
            <div>
              <CardTitle>Recent Orders</CardTitle>
              <CardDescription>Your latest pharmacy orders and fulfillment status.</CardDescription>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href="/account/orders">All orders</Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {dashboard.recentOrders.length ? (
              dashboard.recentOrders.map((order) => (
                <div
                  key={order.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/40"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-slate-950 dark:text-white">{order.orderNo}</p>
                        <Badge variant={getOrderStatusVariant(order.status)}>{formatOrderStatus(order.status)}</Badge>
                        {order.prescriptionItems ? <Badge variant="outline">Rx items: {order.prescriptionItems}</Badge> : null}
                      </div>
                      <p className="text-sm text-slate-600 dark:text-slate-300">
                        {order.productNames.slice(0, 2).join(", ")}
                        {order.productNames.length > 2 ? ` +${order.productNames.length - 2} more` : ""}
                      </p>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
                        <span>{format(order.placedAt, "dd MMM yyyy")}</span>
                        <span>{order.itemCount} items</span>
                        <span>{order.destination}</span>
                      </div>
                    </div>

                    <div className="text-left sm:text-right">
                      <p className="text-lg font-semibold text-slate-950 dark:text-white">{formatBDT(order.total)}</p>
                      <p className="text-xs text-slate-600 dark:text-slate-400">{formatPaymentStatus(order.paymentStatus)}</p>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <EmptyState
                title="No orders yet"
                description="Your medicine order history will appear here after checkout."
                className="min-h-32"
              />
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Order Status Mix</CardTitle>
              <CardDescription>A quick view of where your orders are right now.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {dashboard.statusBreakdown.length ? (
                dashboard.statusBreakdown.map((item) => (
                  <div key={item.status} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-slate-700 dark:text-slate-200">{formatOrderStatus(item.status)}</span>
                      <span className="text-slate-600 dark:text-slate-400">{item.count}</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-2 rounded-full bg-emerald-600"
                        style={{ width: `${Math.max(14, (item.count / statusMax) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-600 dark:text-slate-300">Status data will appear after your first order.</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-start justify-between gap-3">
              <div>
                <CardTitle>Cart Snapshot</CardTitle>
                <CardDescription>{dashboard.cartPreview.itemCount} items waiting in your cart.</CardDescription>
              </div>
              <ShoppingCart className="h-5 w-5 text-emerald-700 dark:text-emerald-300" />
            </CardHeader>
            <CardContent className="space-y-3">
              {dashboard.cartPreview.items.length ? (
                <>
                  {dashboard.cartPreview.items.map((item) => (
                    <div key={item.id} className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                      <div>
                        <p className="font-medium text-slate-950 dark:text-white">{item.name}</p>
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          {item.genericName} {item.strength ? `• ${item.strength}` : ""}
                        </p>
                      </div>
                      <div className="text-right text-sm">
                        <p className="font-semibold text-slate-950 dark:text-white">{item.quantity}x</p>
                        <p className="text-slate-600 dark:text-slate-400">{formatBDT(item.salePrice)}</p>
                      </div>
                    </div>
                  ))}

                  <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 dark:bg-slate-800/70">
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-200">Estimated subtotal</p>
                    <p className="text-lg font-semibold text-slate-950 dark:text-white">
                      {formatBDT(dashboard.cartPreview.subtotal)}
                    </p>
                  </div>

                  <Button asChild className="w-full">
                    <Link href="/cart">Continue to Cart</Link>
                  </Button>
                </>
              ) : (
                <EmptyState title="Cart is empty" description="Add medicines to cart for quick checkout." className="min-h-32" />
              )}
            </CardContent>
          </Card>
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-[0.95fr_1.25fr]">
        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-4">
            <div>
              <CardTitle>Saved Addresses</CardTitle>
              <CardDescription>Delivery points for fast pharmacy dispatch across Bangladesh.</CardDescription>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href="/account/addresses">Manage</Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {dashboard.addresses.length ? (
              dashboard.addresses.map((address) => (
                <div key={address.id} className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-slate-950 dark:text-white">{address.label}</p>
                    {address.isDefault ? <Badge variant="secondary">Default</Badge> : null}
                  </div>
                  <p className="mt-2 text-sm text-slate-700 dark:text-slate-200">{address.fullName}</p>
                  <p className="text-sm text-slate-600 dark:text-slate-300">{address.phone}</p>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                    {address.addressLine1}
                    {address.addressLine2 ? `, ${address.addressLine2}` : ""}
                  </p>
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    {address.area}, {address.district}
                    {address.postalCode ? ` ${address.postalCode}` : ""}
                  </p>
                </div>
              ))
            ) : (
              <EmptyState title="No saved addresses" description="Add a delivery address to speed up checkout." className="min-h-32" />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-4">
            <div>
              <CardTitle>Wishlist Preview</CardTitle>
              <CardDescription>Items you saved for later reorder or price comparison.</CardDescription>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href="/account/wishlist" className="inline-flex items-center gap-2">
                Open wishlist
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {dashboard.wishlistPreview.length ? (
              <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                {dashboard.wishlistPreview.map((product) => (
                  <ProductCard
                    key={product.id}
                    id={product.id}
                    slug={product.slug}
                    name={product.name}
                    strength={product.strength}
                    salePrice={product.salePrice}
                    mrp={product.mrp}
                    stock={product.stock}
                    genericName={product.genericName}
                    prescriptionRequired={product.prescriptionRequired}
                    imageUrl={product.primaryImage}
                    language={language}
                  />
                ))}
              </div>
            ) : (
              <EmptyState title="Wishlist is empty" description="Save useful products here for faster future ordering." />
            )}
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <Card className="border-slate-200 dark:border-slate-800">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Need another refill?</CardTitle>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" className="w-full">
              <Link href="/search">Search by brand or generic</Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="border-slate-200 dark:border-slate-800">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Prescription-safe ordering</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Prescription products remain flagged and pharmacist-reviewed before dispatch.
            </p>
          </CardContent>
        </Card>

        <Card className="border-slate-200 dark:border-slate-800">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Payments and checkout</CardTitle>
          </CardHeader>
          <CardContent className="flex items-start gap-3">
            <WalletCards className="mt-0.5 h-5 w-5 text-emerald-700 dark:text-emerald-300" />
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Review totals in BDT, saved addresses, and cart items before placing your next order.
            </p>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
