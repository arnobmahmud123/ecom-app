import type { ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { format } from "date-fns";

import { requirePermission } from "@/auth/access";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BidClientSubmissionForm } from "@/features/bids/bid-client-submission-form";
import { BidForm } from "@/features/bids/bid-form";
import { BidInternalReviewForm } from "@/features/bids/bid-internal-review-form";
import { formatCurrency } from "@/lib/utils";
import { getBidCreateOptions, getBidDetailForView } from "@/server/bids";

export default async function BidDetailPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requirePermission("bids.manage");
  const { id } = await params;
  const bid = await getBidDetailForView(id, session.user);

  if (!bid) {
    notFound();
  }

  const createOptions = bid.actions.canCreateRebid ? await getBidCreateOptions(session.user) : [];
  const rebidOption = createOptions.filter((option) => option.workOrderId === bid.workOrderId);
  const allowedClientActions: ("SUBMIT" | "APPROVE" | "REJECT")[] =
    bid.clientSubmissionStatus === "READY"
      ? ["SUBMIT", "REJECT"]
      : bid.clientSubmissionStatus === "SUBMITTED"
        ? ["APPROVE", "REJECT"]
        : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${bid.workOrder.orderNumber} ${bid.type.toLowerCase()} bid`}
        description={`${bid.id} • ${bid.workOrder.address}`}
        actions={
          <>
            <StatusBadge value={bid.type} />
            <StatusBadge value={bid.status} />
          </>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <Card>
          <CardHeader>
            <CardTitle>Workflow summary</CardTitle>
            <CardDescription>Approval state, threshold snapshot, and current decision path.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Row label="Work order" value={<Link href={`/work-orders/${bid.workOrderId}`} className="hover:underline">{bid.workOrder.orderNumber}</Link>} />
            <Row label="Client" value={`${bid.clientName} (${bid.clientCode})`} />
            <Row label="Contractor" value={bid.contractorName} />
            <Row label="Work order status" value={<StatusBadge value={bid.workOrderStatus} />} />
            <Row label="Internal review" value={<StatusBadge value={bid.internalReviewStatus} />} />
            <Row label="Client submission" value={<StatusBadge value={bid.clientSubmissionStatus} />} />
            <Row label="Amount" value={formatCurrency(bid.amountCents / 100)} />
            <Row
              label="Threshold"
              value={bid.thresholdAmountCents !== null ? formatCurrency(bid.thresholdAmountCents / 100) : "None"}
            />
            <Row label="Created by" value={bid.createdByName} />
            <Row label="Reviewed by" value={bid.reviewedByName ?? "Pending"} />
            <Row label="Submitted at" value={formatDate(bid.submittedAt)} />
            <Row label="Latest activity" value={bid.latestActivitySummary} />
            {bid.parentBid ? (
              <div className="rounded-2xl border border-border/70 bg-white/70 p-4">
                <p className="text-sm font-medium">Parent bid</p>
                <Link href={`/bids/${bid.parentBid.id}`} className="mt-2 inline-flex hover:underline">
                  {bid.parentBid.id}
                </Link>
                <p className="mt-1 text-sm text-muted-foreground">
                  {bid.parentBid.type.replaceAll("_", " ")} • {formatCurrency(bid.parentBid.amountCents / 100)}
                </p>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <div className="space-y-6">
          {bid.actions.canReview && bid.internalReviewStatus === "PENDING" ? (
            <BidInternalReviewForm
              bidId={bid.id}
              amountCents={bid.amountCents}
              thresholdAmountCents={bid.thresholdAmountCents}
              requiresClientApproval={bid.requiresClientApproval}
            />
          ) : null}

          {bid.actions.canManageClientSubmission && allowedClientActions.length > 0 ? (
            <BidClientSubmissionForm
              bidId={bid.id}
              allowedActions={allowedClientActions}
              defaultClientReference={bid.clientReference}
            />
          ) : null}

          {bid.actions.canCreateRebid && rebidOption.length > 0 ? (
            <BidForm
              options={rebidOption}
              title="Submit rebid"
              description="Create the next rebid revision against this work order."
              submitLabel="Submit rebid"
              defaultWorkOrderId={bid.workOrderId}
              defaultParentBidId={bid.id}
              defaultType="REBID"
              defaultReason="Rebid submitted with updated line items after review feedback."
            />
          ) : null}
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Bid items</CardTitle>
            <CardDescription>Normalized line-item pricing that drives the total.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {bid.lineItems.map((item) => (
              <div key={item.id} className="rounded-2xl border border-border/70 bg-white/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-medium">
                      {item.lineCode} • {item.description}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Qty {item.quantity} @ {formatCurrency(item.unitPriceCents / 100)}
                    </p>
                  </div>
                  <p className="font-semibold">{formatCurrency(item.totalPriceCents / 100)}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Audit trail</CardTitle>
              <CardDescription>Workflow-safe activity log for review, client submission, and rebid actions.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {bid.auditTrail.length === 0 ? (
                <p className="text-sm text-muted-foreground">No audit events recorded yet.</p>
              ) : (
                bid.auditTrail.map((entry) => (
                  <div key={entry.id} className="rounded-2xl border border-border/70 bg-white/70 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-medium">{entry.summary}</p>
                        <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
                          {entry.actorName} • {formatDate(entry.createdAt)}
                        </p>
                      </div>
                      <StatusBadge value={entry.action} />
                    </div>
                    {entry.metadata ? (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {Object.entries(entry.metadata).map(([key, value]) => (
                          <Badge key={`${entry.id}-${key}`}>
                            {key}: {String(value)}
                          </Badge>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Rebid chain</CardTitle>
              <CardDescription>Downstream bid revisions linked back to this bid.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {bid.rebids.length === 0 ? (
                <p className="text-sm text-muted-foreground">No rebids linked to this bid yet.</p>
              ) : (
                bid.rebids.map((rebid) => (
                  <div key={rebid.id} className="rounded-2xl border border-border/70 bg-white/70 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <Link href={`/bids/${rebid.id}`} className="font-medium hover:underline">
                          {rebid.id}
                        </Link>
                        <p className="text-sm text-muted-foreground">
                          {formatCurrency(rebid.amountCents / 100)} • {formatDate(rebid.submittedAt)}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <StatusBadge value={rebid.status} />
                        <StatusBadge value={rebid.internalReviewStatus} />
                      </div>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Row({
  label,
  value
}: {
  label: string;
  value: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-border/50 py-2 last:border-b-0">
      <p className="text-sm text-muted-foreground">{label}</p>
      <div className="text-right text-sm font-medium">{value}</div>
    </div>
  );
}

function formatDate(value?: string | null) {
  if (!value) {
    return "N/A";
  }

  return format(new Date(value), "MMM d, yyyy h:mm a");
}
