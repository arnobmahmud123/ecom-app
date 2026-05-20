"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatCurrency } from "@/lib/utils";

export function BidInternalReviewForm({
  bidId,
  amountCents,
  thresholdAmountCents,
  requiresClientApproval
}: {
  bidId: string;
  amountCents: number;
  thresholdAmountCents: number | null;
  requiresClientApproval: boolean;
}) {
  const router = useRouter();
  const [decision, setDecision] = useState("APPROVED");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <form
      className="space-y-4 rounded-2xl border border-border/80 bg-white/70 p-4"
      onSubmit={(event) => {
        event.preventDefault();

        startTransition(async () => {
          setMessage(null);
          setError(null);

          const response = await fetch(`/api/bids/${bidId}/internal-review`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              decision,
              note
            })
          });

          const payload = await response.json();

          if (!response.ok) {
            setError(payload.message ?? "Unable to save bid review.");
            return;
          }

          setMessage(payload.message ?? "Bid review saved.");
          router.refresh();
        });
      }}
    >
      <div>
        <p className="font-medium">Internal review</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Amount {formatCurrency(amountCents / 100)}
          {thresholdAmountCents !== null ? ` against threshold ${formatCurrency(thresholdAmountCents / 100)}.` : "."}{" "}
          {requiresClientApproval
            ? "Approval will open a client submission step."
            : "Approval will finalize without client escalation."}
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="bidReviewDecision">Decision</Label>
        <select
          id="bidReviewDecision"
          className="flex h-10 w-full rounded-xl border border-border bg-white/80 px-3 py-2 text-sm shadow-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
          value={decision}
          onChange={(event) => setDecision(event.target.value)}
        >
          <option value="APPROVED">Approve</option>
          <option value="CHANGES_REQUESTED">Request changes</option>
          <option value="REJECTED">Reject</option>
        </select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="bidReviewNote">Review note</Label>
        <Textarea
          id="bidReviewNote"
          value={note}
          placeholder="Explain approval context, requested changes, or the rejection reason."
          onChange={(event) => setNote(event.target.value)}
        />
      </div>

      {error ? <p className="text-sm text-rose-600">{error}</p> : null}
      {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}

      <Button type="submit" disabled={isPending}>
        {isPending ? "Saving..." : "Save internal review"}
      </Button>
    </form>
  );
}
