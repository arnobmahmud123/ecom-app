import Link from "next/link";
import { format } from "date-fns";
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  ClipboardList,
  ImageIcon,
  Package,
  Receipt,
  ScanSearch,
  Warehouse,
} from "lucide-react";

import { PageTitle } from "@/components/admin/page-title";
import { SalesChart } from "@/components/admin/sales-chart";
import { TopProductsTable } from "@/components/admin/top-products-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { formatBDT } from "@/lib/currency";
import {
  formatOrderStatus,
  formatPaymentStatus,
  formatPurchaseStatus,
  getOrderStatusVariant,
  getPaymentStatusVariant,
  getPurchaseStatusVariant,
} from "@/lib/status";
import { getAdminDashboardData, getSalesSeries } from "@/server/queries";

export const metadata = {
  title: "Admin Dashboard",
};

const quickLinks = [
  { href: "/admin/orders", label: "Order queue", icon: ClipboardList },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/inventory/alerts", label: "Inventory alerts", icon: AlertTriangle },
  { href: "/admin/reports", label: "Reports", icon: ScanSearch },
] as const;

export default async function AdminDashboardPage() {
  const [dashboard, series] = await Promise.all([getAdminDashboardData(), getSalesSeries(14)]);
  const orderStatusMax = Math.max(1, ...dashboard.monthlyOrders.map((item) => item.count));

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-[2rem] border border-slate-200 bg-gradient-to-br from-white via-sky-50 to-emerald-50 px-6 py-6 shadow-sm dark:border-slate-800 dark:from-slate-950 dark:via-slate-950 dark:to-slate-900">
        <div className="flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
          <div className="space-y-3">
            <Badge variant="secondary" className="w-fit bg-white/80 text-slate-900 dark:bg-slate-800 dark:text-slate-100">
              Live Operations
            </Badge>
            <PageTitle
              title="Admin Dashboard"
              subtitle="Sales, fulfillment, stock risk, warehouse position, and content review from one operational view."
            />
            <div className="flex flex-wrap gap-3 text-sm text-slate-700 dark:text-slate-300">
              <span>{dashboard.cards.openOrders} orders need action</span>
              <span>{dashboard.cards.lowStockCount} products below reorder level</span>
              <span>{dashboard.cards.expiryRisk} batches within 60 days of expiry</span>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {quickLinks.map((item) => {
              const Icon = item.icon;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="rounded-2xl border border-white/60 bg-white/80 px-4 py-4 text-sm font-medium text-slate-900 shadow-sm transition hover:border-emerald-200 hover:bg-white dark:border-slate-800 dark:bg-slate-900/90 dark:text-slate-100 dark:hover:border-slate-700"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Icon className="h-4 w-4 text-emerald-700 dark:text-emerald-300" />
                      <span>{item.label}</span>
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-500" />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Orders</CardDescription>
            <CardTitle className="text-3xl">{dashboard.cards.totalOrders}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-600 dark:text-slate-300">{dashboard.cards.openOrders} currently active in queue.</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Customers</CardDescription>
            <CardTitle className="text-3xl">{dashboard.cards.totalCustomers}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-600 dark:text-slate-300">Registered customer accounts purchasing from the storefront.</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Month Revenue</CardDescription>
            <CardTitle className="text-3xl">{formatBDT(dashboard.cards.monthRevenue)}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-600 dark:text-slate-300">Paid revenue booked since the start of this month.</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Stock Value</CardDescription>
            <CardTitle className="text-3xl">{formatBDT(dashboard.cards.stockValue)}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-600 dark:text-slate-300">Approximate purchase-cost value of in-stock inventory.</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Payment Reviews</CardDescription>
            <CardTitle className="text-3xl">{dashboard.cards.pendingPaymentReview}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Manual bKash, Nagad, and bank-transfer orders awaiting proof verification.
            </p>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.45fr_0.95fr]">
        <Card>
          <CardHeader>
            <CardTitle>14 Day Sales Trend</CardTitle>
            <CardDescription>Paid sales volume over the past two weeks.</CardDescription>
          </CardHeader>
          <CardContent>
            <SalesChart data={series} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Monthly Order Status</CardTitle>
            <CardDescription>Status mix for orders placed this month.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {dashboard.monthlyOrders.length ? (
              dashboard.monthlyOrders.map((item) => (
                <div key={item.status} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-700 dark:text-slate-200">{formatOrderStatus(item.status)}</span>
                    <span className="text-slate-600 dark:text-slate-400">{item.count}</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-2 rounded-full bg-emerald-600"
                      style={{ width: `${Math.max(16, (item.count / orderStatusMax) * 100)}%` }}
                    />
                  </div>
                </div>
              ))
            ) : (
              <EmptyState title="No monthly order data" description="Status metrics will appear after orders are placed." className="min-h-32" />
            )}
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.3fr_0.9fr]">
        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-4">
            <div>
              <CardTitle>Recent Order Queue</CardTitle>
              <CardDescription>Newest orders with customer, payment, and item counts.</CardDescription>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/orders">Open all orders</Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {dashboard.recentOrders.map((order) => (
              <div key={order.id} className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-slate-950 dark:text-white">{order.orderNo}</p>
                      <Badge variant={getOrderStatusVariant(order.status)}>{formatOrderStatus(order.status)}</Badge>
                      <Badge variant={getPaymentStatusVariant(order.paymentStatus)}>{formatPaymentStatus(order.paymentStatus)}</Badge>
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600 dark:text-slate-300">
                      <span>{order.customerName}</span>
                      <span>{format(order.placedAt, "dd MMM yyyy, hh:mm a")}</span>
                      <span>{order.itemCount} items</span>
                    </div>
                  </div>
                  <p className="text-lg font-semibold text-slate-950 dark:text-white">{formatBDT(order.total)}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-start justify-between gap-4">
              <div>
                <CardTitle>Low Stock Watchlist</CardTitle>
                <CardDescription>Immediate reorder risks against threshold.</CardDescription>
              </div>
              <Badge variant="warning">{dashboard.cards.lowStockCount}</Badge>
            </CardHeader>
            <CardContent className="space-y-3">
              {dashboard.lowStock.length ? (
                dashboard.lowStock.map((item) => (
                  <div key={item.id} className="rounded-2xl border border-slate-200 p-3 dark:border-slate-800">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="font-medium text-slate-950 dark:text-white">{item.name}</p>
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          {item.sku} • {item.categoryName}
                        </p>
                      </div>
                      <div className="text-right text-sm">
                        <p className="font-semibold text-rose-700 dark:text-rose-300">{item.stock} left</p>
                        <p className="text-slate-600 dark:text-slate-400">ROP {item.reorderThreshold}</p>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <EmptyState title="No low stock items" description="Reorder thresholds are currently healthy." className="min-h-28" />
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-start justify-between gap-4">
              <div>
                <CardTitle>Near Expiry Batches</CardTitle>
                <CardDescription>Stock within the next 60 days.</CardDescription>
              </div>
              <Badge variant="warning">{dashboard.cards.expiryRisk}</Badge>
            </CardHeader>
            <CardContent className="space-y-3">
              {dashboard.nearExpiry.length ? (
                dashboard.nearExpiry.map((item) => (
                  <div key={item.id} className="rounded-2xl border border-slate-200 p-3 dark:border-slate-800">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-medium text-slate-950 dark:text-white">{item.productName}</p>
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          Batch {item.batchNo} • {item.warehouseName}
                        </p>
                      </div>
                      <div className="text-right text-sm">
                        <p className="font-semibold text-amber-700 dark:text-amber-300">{format(item.expiryDate, "dd MMM yyyy")}</p>
                        <p className="text-slate-600 dark:text-slate-400">{item.quantity} units</p>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <EmptyState title="No near-expiry stock" description="No batches currently fall in the 60 day alert window." className="min-h-28" />
              )}
            </CardContent>
          </Card>
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1fr_1fr]">
        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-4">
            <div>
              <CardTitle>Warehouse Summary</CardTitle>
              <CardDescription>Units, SKU spread, and stock value by location.</CardDescription>
            </div>
            <Warehouse className="h-5 w-5 text-emerald-700 dark:text-emerald-300" />
          </CardHeader>
          <CardContent className="space-y-3">
            {dashboard.warehouseSummary.map((item) => (
              <div key={item.warehouseId} className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-slate-950 dark:text-white">{item.warehouseName}</p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">{item.warehouseCode}</p>
                  </div>
                  <Badge variant="secondary">{item.productCount} SKUs</Badge>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl bg-slate-50 px-4 py-3 dark:bg-slate-800/70">
                    <p className="text-xs uppercase tracking-wide text-slate-600 dark:text-slate-400">Units on hand</p>
                    <p className="mt-1 text-xl font-semibold text-slate-950 dark:text-white">{item.totalUnits}</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 px-4 py-3 dark:bg-slate-800/70">
                    <p className="text-xs uppercase tracking-wide text-slate-600 dark:text-slate-400">Stock value</p>
                    <p className="mt-1 text-xl font-semibold text-slate-950 dark:text-white">{formatBDT(item.stockValue)}</p>
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Purchases This Month</CardTitle>
            <CardDescription>Inbound procurement volume and latest supplier invoices.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              {dashboard.purchaseStatus.length ? (
                dashboard.purchaseStatus.map((item) => (
                  <div key={item.status} className="rounded-2xl border border-slate-200 p-4 text-center dark:border-slate-800">
                    <Badge variant={getPurchaseStatusVariant(item.status)} className="mx-auto">
                      {formatPurchaseStatus(item.status)}
                    </Badge>
                    <p className="mt-3 text-2xl font-semibold text-slate-950 dark:text-white">{item.count}</p>
                  </div>
                ))
              ) : (
                <div className="sm:col-span-3">
                  <EmptyState title="No purchases this month" description="Recent procurement activity will appear here." className="min-h-28" />
                </div>
              )}
            </div>

            <div className="space-y-3">
              {dashboard.recentPurchases.map((item) => (
                <div key={item.id} className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-slate-950 dark:text-white">{item.invoiceNo}</p>
                        <Badge variant={getPurchaseStatusVariant(item.status)}>{formatPurchaseStatus(item.status)}</Badge>
                      </div>
                      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                        {item.supplierName} • {item.warehouseName}
                      </p>
                    </div>
                    <div className="text-left sm:text-right">
                      <p className="font-semibold text-slate-950 dark:text-white">{formatBDT(item.total)}</p>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        {item.units} units • {format(item.purchaseDate, "dd MMM yyyy")}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </section>

      <section>
        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-4">
            <div>
              <CardTitle>Bangladesh Source Health</CardTitle>
              <CardDescription>Focused health view for Renata, Beximco, and ACI imports.</CardDescription>
            </div>
            <ScanSearch className="h-5 w-5 text-cyan-700 dark:text-cyan-300" />
          </CardHeader>
          <CardContent className="grid gap-4 xl:grid-cols-3">
            {dashboard.bangladeshSourceHealth.map((item) => (
              <Link
                key={item.source}
                href={`/admin/imports?source=${item.source}`}
                className="rounded-3xl border border-slate-200 p-5 transition hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-900/70"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-lg font-semibold text-slate-950 dark:text-white">{item.label}</p>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      {item.lastJobStatus
                        ? `${item.lastJobStatus} • ${format(item.lastJobAt ?? new Date(), "dd MMM yyyy")}`
                        : "No recent import job"}
                    </p>
                  </div>
                  <Badge variant={item.pendingReviews > 0 || item.stagingFailures > 0 ? "warning" : "secondary"}>
                    {item.pendingReviews > 0 || item.stagingFailures > 0 ? "Needs attention" : "Healthy"}
                  </Badge>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-slate-50 px-4 py-3 dark:bg-slate-800/70">
                    <p className="text-xs uppercase tracking-wide text-slate-600 dark:text-slate-400">Catalog</p>
                    <p className="mt-1 text-2xl font-semibold text-slate-950 dark:text-white">{item.totalProducts}</p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 px-4 py-3 dark:bg-slate-800/70">
                    <p className="text-xs uppercase tracking-wide text-slate-600 dark:text-slate-400">Sellable</p>
                    <p className="mt-1 text-2xl font-semibold text-slate-950 dark:text-white">{item.sellableProducts}</p>
                  </div>
                  <div className="rounded-2xl bg-amber-50 px-4 py-3 dark:bg-amber-950/20">
                    <p className="text-xs uppercase tracking-wide text-amber-700 dark:text-amber-300">Pending review</p>
                    <p className="mt-1 text-2xl font-semibold text-slate-950 dark:text-white">{item.pendingReviews}</p>
                  </div>
                  <div className="rounded-2xl bg-rose-50 px-4 py-3 dark:bg-rose-950/20">
                    <p className="text-xs uppercase tracking-wide text-rose-700 dark:text-rose-300">Staging issues</p>
                    <p className="mt-1 text-2xl font-semibold text-slate-950 dark:text-white">{item.stagingFailures}</p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between text-sm font-medium text-cyan-700 dark:text-cyan-300">
                  <span>Open source queue</span>
                  <ArrowRight className="h-4 w-4" />
                </div>
              </Link>
            ))}
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <CardHeader>
            <CardTitle>Top Products</CardTitle>
            <CardDescription>Best-selling products by units and sales value.</CardDescription>
          </CardHeader>
          <CardContent>
            <TopProductsTable rows={dashboard.topProducts} />
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Top Categories</CardTitle>
              <CardDescription>Highest product density in current catalog.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {dashboard.topCategories.map((item) => (
                <div key={item.categoryName} className="flex items-center justify-between rounded-2xl border border-slate-200 p-3 dark:border-slate-800">
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-slate-100 p-2 dark:bg-slate-800">
                      <Boxes className="h-4 w-4 text-slate-700 dark:text-slate-300" />
                    </div>
                    <p className="font-medium text-slate-950 dark:text-white">{item.categoryName}</p>
                  </div>
                  <Badge variant="secondary">{item.count}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Publishing Queue</CardTitle>
              <CardDescription>Outstanding content and data-review tasks.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Link
                href="/admin/content/images"
                className="flex items-center justify-between rounded-2xl border border-slate-200 p-4 transition hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/70"
              >
                <div className="flex items-center gap-3">
                  <ImageIcon className="h-4 w-4 text-emerald-700 dark:text-emerald-300" />
                  <div>
                    <p className="font-medium text-slate-950 dark:text-white">Image approvals</p>
                    <p className="text-sm text-slate-600 dark:text-slate-300">{dashboard.cards.pendingImageReviews} candidates pending review</p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-500" />
              </Link>

              <Link
                href="/admin/orders"
                className="flex items-center justify-between rounded-2xl border border-slate-200 p-4 transition hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/70"
              >
                <div className="flex items-center gap-3">
                  <Receipt className="h-4 w-4 text-rose-700 dark:text-rose-300" />
                  <div>
                    <p className="font-medium text-slate-950 dark:text-white">Payment review queue</p>
                    <p className="text-sm text-slate-600 dark:text-slate-300">{dashboard.cards.pendingPaymentReview} manual payments pending review</p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-500" />
              </Link>

              <Link
                href="/admin/imports"
                className="flex items-center justify-between rounded-2xl border border-slate-200 p-4 transition hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/70"
              >
                <div className="flex items-center gap-3">
                  <ScanSearch className="h-4 w-4 text-cyan-700 dark:text-cyan-300" />
                  <div>
                    <p className="font-medium text-slate-950 dark:text-white">Import pipeline</p>
                    <p className="text-sm text-slate-600 dark:text-slate-300">{dashboard.cards.pendingImports} jobs are queued or running</p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-500" />
              </Link>

              <Link
                href="/admin/coupons"
                className="flex items-center justify-between rounded-2xl border border-slate-200 p-4 transition hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/70"
              >
                <div className="flex items-center gap-3">
                  <Receipt className="h-4 w-4 text-amber-700 dark:text-amber-300" />
                  <div>
                    <p className="font-medium text-slate-950 dark:text-white">Active coupons</p>
                    <p className="text-sm text-slate-600 dark:text-slate-300">{dashboard.cards.activeCoupons} coupon rules available for checkout</p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-500" />
              </Link>
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
}
