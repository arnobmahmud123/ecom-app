"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";

type AllowedAction = "SUBMIT" | "APPROVE" | "REJECT";

export function BidClientSubmissionForm({
  bidId,
  allowedActions,
  defaultClientReference
}: {
  bidId: string;
  allowedActions: AllowedAction[];
  defaultClientReference?: string | null;
}) {
  const router = useRouter();
  const [action, setAction] = useState<AllowedAction>(allowedActions[0] ?? "SUBMIT");
  const [clientReference, setClientReference] = useState(defaultClientReference ?? "");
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

          const response = await fetch(`/api/bids/${bidId}/client-submission`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              action,
              clientReference,
              note
            })
          });

          const payload = await response.json();

          if (!response.ok) {
            setError(payload.message ?? "Unable to update client submission.");
            return;
          }

          setMessage(payload.message ?? "Client submission updated.");
          router.refresh();
        });
      }}
    >
      <div>
        <p className="font-medium">Client submission</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Track the handoff to the client and record the client’s final decision on threshold-triggered bids.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="clientAction">Action</Label>
        <select
          id="clientAction"
          className="flex h-10 w-full rounded-xl border border-border bg-white/80 px-3 py-2 text-sm shadow-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
          value={action}
          onChange={(event) => setAction(event.target.value as AllowedAction)}
        >
          {allowedActions.map((option) => (
            <option key={option} value={option}>
              {option === "SUBMIT" ? "Submit to client" : option === "APPROVE" ? "Record approval" : "Record rejection"}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="clientReference">Client reference</Label>
        <Input
          id="clientReference"
          value={clientReference}
          placeholder="Client quote / approval reference"
          onChange={(event) => setClientReference(event.target.value)}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="clientNote">Note</Label>
        <Textarea
          id="clientNote"
          value={note}
          placeholder="Submission context, approval note, or rejection feedback"
          onChange={(event) => setNote(event.target.value)}
        />
      </div>

      {error ? <p className="text-sm text-rose-600">{error}</p> : null}
      {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}

      <Button type="submit" disabled={isPending}>
        {isPending ? "Saving..." : "Save client action"}
      </Button>
    </form>
  );
}
