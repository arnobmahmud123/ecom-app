import Link from "next/link";

import { requirePermission } from "@/auth/access";
import { DataTable } from "@/components/shared/data-table";
import { MetricCard } from "@/components/shared/metric-card";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatCurrency, formatPercent } from "@/lib/utils";
import { getAccountingSnapshot } from "@/server/accounting";

export default async function AccountingPage() {
  await requirePermission("accounting.view");
  const snapshot = await getAccountingSnapshot();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Accounting"
        description="Receivable, payable, invoice-readiness, and work-order profitability views for accounting and executive roles."
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <MetricCard label="Open receivables" value={formatCurrency(snapshot.overview.openReceivablesCents / 100)} />
        <MetricCard label="Open payables" value={formatCurrency(snapshot.overview.openPayablesCents / 100)} />
        <MetricCard label="Projected profit" value={formatCurrency(snapshot.overview.projectedProfitCents / 100)} />
        <MetricCard label="Invoice ready" value={`${snapshot.overview.invoiceReadyCount}`} />
        <MetricCard label="Payout ready" value={`${snapshot.overview.payoutReadyCount}`} />
      </div>

      <Tabs defaultValue="receivables" className="space-y-4">
        <TabsList>
          <TabsTrigger value="receivables">Receivables</TabsTrigger>
          <TabsTrigger value="payables">Payables</TabsTrigger>
          <TabsTrigger value="profitability">Profitability</TabsTrigger>
        </TabsList>

        <TabsContent value="receivables">
          <Card>
            <CardHeader>
              <CardTitle>Receivable view</CardTitle>
              <CardDescription>Client billable amounts, invoice-ready states, deductions, and outstanding balances.</CardDescription>
            </CardHeader>
            <CardContent>
              <DataTable
                rows={snapshot.receivables}
                mobileTitle={(row) => row.orderNumber}
                columns={[
                  {
                    key: "order",
                    label: "Order",
                    render: (row) => (
                      <div className="space-y-1">
                        <Link href={`/work-orders/${row.workOrderId}`} className="font-medium hover:underline">
                          {row.orderNumber}
                        </Link>
                        <p className="text-xs text-muted-foreground">
                          {row.clientName} ({row.clientCode})
                        </p>
                      </div>
                    )
                  },
                  {
                    key: "status",
                    label: "Invoice status",
                    render: (row) => <StatusBadge value={row.receivableStatus} />
                  },
                  {
                    key: "billable",
                    label: "Billable",
                    render: (row) => (
                      <div className="space-y-1">
                        <p>{formatCurrency(row.totalCents / 100)}</p>
                        <p className="text-xs text-muted-foreground">
                          Base {formatCurrency(row.subtotalCents / 100)} + Fees {formatCurrency(row.feesCents / 100)} - Deductions{" "}
                          {formatCurrency(row.deductionAmountCents / 100)}
                        </p>
                      </div>
                    )
                  },
                  {
                    key: "outstanding",
                    label: "Outstanding",
                    render: (row) => <span>{formatCurrency(row.outstandingCents / 100)}</span>
                  },
                  {
                    key: "invoice",
                    label: "Invoice / due",
                    render: (row) => (
                      <div className="space-y-1">
                        <p>
                          {row.invoiceNumber ??
                            (row.receivableStatus === "READY_TO_INVOICE" ? "Pending invoice" : "Draft")}
                        </p>
                        <p className="text-xs text-muted-foreground">{formatDate(row.dueAt)}</p>
                      </div>
                    )
                  },
                  {
                    key: "reason",
                    label: "Readiness",
                    render: (row) => <span className="text-sm text-muted-foreground">{row.readinessReason}</span>
                  }
                ]}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="payables">
          <Card>
            <CardHeader>
              <CardTitle>Payable view</CardTitle>
              <CardDescription>Contractor gross payables, deduction adjustments, and payout readiness.</CardDescription>
            </CardHeader>
            <CardContent>
              <DataTable
                rows={snapshot.payables}
                mobileTitle={(row) => row.orderNumber}
                columns={[
                  {
                    key: "order",
                    label: "Order",
                    render: (row) => (
                      <div className="space-y-1">
                        <Link href={`/work-orders/${row.workOrderId}`} className="font-medium hover:underline">
                          {row.orderNumber}
                        </Link>
                        <p className="text-xs text-muted-foreground">{row.contractorName}</p>
                      </div>
                    )
                  },
                  {
                    key: "status",
                    label: "Payout status",
                    render: (row) => <StatusBadge value={row.payableStatus} />
                  },
                  {
                    key: "gross",
                    label: "Gross / net",
                    render: (row) => (
                      <div className="space-y-1">
                        <p>{formatCurrency(row.amountCents / 100)}</p>
                        <p className="text-xs text-muted-foreground">
                          Gross {formatCurrency(row.grossAmountCents / 100)} - Deductions {formatCurrency(row.deductionAmountCents / 100)}
                        </p>
                      </div>
                    )
                  },
                  {
                    key: "reference",
                    label: "Reference",
                    render: (row) => (
                      <span>
                        {row.referenceNumber ??
                          (row.payableStatus === "READY_TO_PAY" ? "Pending approval" : "Not issued")}
                      </span>
                    )
                  },
                  {
                    key: "timing",
                    label: "Timing",
                    render: (row) => (
                      <div className="space-y-1">
                        <p>Approved {formatDate(row.approvedAt)}</p>
                        <p className="text-xs text-muted-foreground">Paid {formatDate(row.paidAt)}</p>
                      </div>
                    )
                  },
                  {
                    key: "reason",
                    label: "Readiness",
                    render: (row) => <span className="text-sm text-muted-foreground">{row.readinessReason}</span>
                  }
                ]}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="profitability">
          <Card>
            <CardHeader>
              <CardTitle>Profitability by work order</CardTitle>
              <CardDescription>Billable vs payable tracking with margin and risk classification by order.</CardDescription>
            </CardHeader>
            <CardContent>
              <DataTable
                rows={snapshot.profitability}
                mobileTitle={(row) => row.orderNumber}
                columns={[
                  {
                    key: "order",
                    label: "Order",
                    render: (row) => (
                      <div className="space-y-1">
                        <Link href={`/work-orders/${row.workOrderId}`} className="font-medium hover:underline">
                          {row.orderNumber}
                        </Link>
                        <p className="text-xs text-muted-foreground">
                          {row.clientName} • {row.contractorName}
                        </p>
                      </div>
                    )
                  },
                  {
                    key: "billable",
                    label: "Billable",
                    render: (row) => <span>{formatCurrency(row.billableCents / 100)}</span>
                  },
                  {
                    key: "payable",
                    label: "Payable",
                    render: (row) => <span>{formatCurrency(row.payableCents / 100)}</span>
                  },
                  {
                    key: "profit",
                    label: "Profit",
                    render: (row) => <span>{formatCurrency(row.profitCents / 100)}</span>
                  },
                  {
                    key: "margin",
                    label: "Margin",
                    render: (row) => <span>{row.marginPercent === null ? "N/A" : formatPercent(row.marginPercent)}</span>
                  },
                  {
                    key: "profitability",
                    label: "Profitability",
                    render: (row) => <StatusBadge value={row.profitabilityStatus} />
                  },
                  {
                    key: "financeStates",
                    label: "Finance states",
                    render: (row) => (
                      <div className="flex flex-wrap gap-2">
                        <StatusBadge value={row.receivableStatus} />
                        <StatusBadge value={row.payableStatus} />
                      </div>
                    )
                  }
                ]}
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function formatDate(value?: string | null) {
  if (!value) {
    return "N/A";
  }

  return new Date(value).toLocaleDateString();
}
