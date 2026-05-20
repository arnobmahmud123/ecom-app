"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { WorkOrderStatus } from "@/features/work-orders/domain";

type AvailableTransition = {
  from: WorkOrderStatus;
  to: WorkOrderStatus;
  label: string;
  description: string;
  reasonRequired?: boolean;
};

export function StatusTransitionForm({
  workOrderId,
  currentStatus,
  transitions
}: {
  workOrderId: string;
  currentStatus: WorkOrderStatus;
  transitions: AvailableTransition[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [selectedToStatus, setSelectedToStatus] = useState<WorkOrderStatus | "">(
    transitions[0]?.to ?? ""
  );
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const selectedTransition =
    transitions.find((transition) => transition.to === selectedToStatus) ?? null;

  if (transitions.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Status machine</CardTitle>
          <CardDescription>No transitions are available for your role from the current status.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Status machine</CardTitle>
        <CardDescription>
          Server-validated status transitions backed by the work order domain rules.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();

            if (!selectedTransition) {
              return;
            }

            startTransition(async () => {
              setMessage(null);
              setError(null);

              const response = await fetch(`/api/work-orders/${workOrderId}/status-transitions`, {
                method: "POST",
                headers: {
                  "Content-Type": "application/json"
                },
                body: JSON.stringify({
                  fromStatus: currentStatus,
                  toStatus: selectedTransition.to,
                  reason
                })
              });

              const payload = await response.json();

              if (!response.ok) {
                setError(payload.message ?? "Transition failed.");
                return;
              }

              setMessage(payload.message ?? "Transition saved.");
              router.refresh();
            });
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="transitionTo">Next status</Label>
            <select
              id="transitionTo"
              className="flex h-10 w-full rounded-xl border border-border bg-white/80 px-3 py-2 text-sm shadow-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
              value={selectedToStatus}
              onChange={(event) => setSelectedToStatus(event.target.value as WorkOrderStatus)}
            >
              {transitions.map((transition) => (
                <option key={transition.to} value={transition.to}>
                  {transition.label} ({transition.to.replaceAll("_", " ")})
                </option>
              ))}
            </select>
          </div>

          {selectedTransition ? (
            <div className="rounded-2xl border border-border/70 bg-white/70 p-4">
              <p className="text-sm font-medium">{selectedTransition.label}</p>
              <p className="mt-2 text-sm text-muted-foreground">{selectedTransition.description}</p>
            </div>
          ) : null}

          <div className="space-y-2">
            <Label htmlFor="transitionReason">
              Reason {selectedTransition?.reasonRequired ? "(required)" : "(optional)"}
            </Label>
            <Textarea
              id="transitionReason"
              placeholder="Explain why this transition is happening"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          </div>

          {error ? <p className="text-sm text-rose-600">{error}</p> : null}
          {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}

          <Button type="submit" disabled={isPending}>
            {isPending ? "Applying..." : "Apply transition"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
