import Link from "next/link";

import { requirePermission } from "@/auth/access";
import { DataTable } from "@/components/shared/data-table";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { BidFiltersPanel } from "@/features/bids/bid-filters";
import { BidForm } from "@/features/bids/bid-form";
import { parseBidFilters } from "@/features/bids/domain";
import { formatCurrency } from "@/lib/utils";
import { getBidCreateOptions, listBidsForView } from "@/server/bids";

export default async function BidsPage({
  searchParams
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await requirePermission("bids.manage");
  const filters = parseBidFilters(await searchParams);
  const [bids, createOptions] = await Promise.all([
    listBidsForView(session.user, filters),
    getBidCreateOptions(session.user)
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Bid and rebid"
        description="Threshold-aware bid queue with internal review, client submission tracking, and rebid follow-up."
      />

      <div className="grid gap-4 md:grid-cols-4">
        <SummaryCard label="Accessible bids" value={bids.summary.total} />
        <SummaryCard label="Pending review" value={bids.summary.pendingReview} />
        <SummaryCard label="Awaiting client" value={bids.summary.awaitingClient} />
        <SummaryCard label="Changes / rejected" value={bids.summary.changesRequired} />
      </div>

      <BidFiltersPanel filters={bids.filters} />

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <DataTable
          rows={bids.rows}
          mobileTitle={(row) => row.orderNumber}
          columns={[
            {
              key: "order",
              label: "Order",
              render: (row) => (
                <div className="space-y-1">
                  <Link href={`/bids/${row.id}`} className="font-medium hover:underline">
                    {row.orderNumber}
                  </Link>
                  <p className="text-xs text-muted-foreground">{row.contractorName}</p>
                </div>
              )
            },
            {
              key: "type",
              label: "Type",
              render: (row) => <StatusBadge value={row.type} />
            },
            {
              key: "amount",
              label: "Amount",
              render: (row) => (
                <div className="space-y-1">
                  <p>{formatCurrency(row.amountCents / 100)}</p>
                  <p className="text-xs text-muted-foreground">
                    {row.thresholdAmountCents !== null
                      ? `Threshold ${formatCurrency(row.thresholdAmountCents / 100)}`
                      : "No threshold"}
                  </p>
                </div>
              )
            },
            {
              key: "internal",
              label: "Internal review",
              render: (row) => <StatusBadge value={row.internalReviewStatus} />
            },
            {
              key: "client",
              label: "Client status",
              render: (row) => <StatusBadge value={row.clientSubmissionStatus} />
            },
            {
              key: "activity",
              label: "Latest activity",
              render: (row) => (
                <div className="space-y-1">
                  <p>{row.latestActivitySummary}</p>
                  <p className="text-xs text-muted-foreground">{new Date(row.latestActivityAt).toLocaleString()}</p>
                </div>
              )
            }
          ]}
        />

        <BidForm
          options={createOptions}
          title="Create bid"
          description="Submit a new initial bid or supplement against an assigned work order."
        />
      </div>
    </div>
  );
}

function SummaryCard({ label, value }: { label: string; value: number }) {
  return (
    <Card>
      <CardContent className="p-4">
        <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">{label}</p>
        <p className="mt-2 text-2xl font-semibold">{value}</p>
      </CardContent>
    </Card>
  );
}
