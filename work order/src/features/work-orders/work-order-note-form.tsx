"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function WorkOrderNoteForm({ workOrderId }: { workOrderId: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [visibility, setVisibility] = useState("INTERNAL");
  const [body, setBody] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      className="space-y-4 rounded-2xl border border-border/80 bg-white/70 p-4"
      onSubmit={(event) => {
        event.preventDefault();

        startTransition(async () => {
          setMessage(null);
          setError(null);

          const response = await fetch(`/api/work-orders/${workOrderId}/notes`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              visibility,
              body
            })
          });

          const payload = await response.json();

          if (!response.ok) {
            setError(payload.message ?? "Unable to save note.");
            return;
          }

          setBody("");
          setMessage(payload.message ?? "Note saved.");
          router.refresh();
        });
      }}
    >
      <div className="grid gap-4 md:grid-cols-[180px_minmax(0,1fr)]">
        <div className="space-y-2">
          <Label htmlFor="noteVisibility">Visibility</Label>
          <select
            id="noteVisibility"
            className="flex h-10 w-full rounded-xl border border-border bg-white/80 px-3 py-2 text-sm shadow-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
            value={visibility}
            onChange={(event) => setVisibility(event.target.value)}
          >
            <option value="INTERNAL">Internal</option>
            <option value="CLIENT">Client</option>
            <option value="CONTRACTOR">Contractor</option>
          </select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="noteBody">Note</Label>
          <Textarea
            id="noteBody"
            value={body}
            placeholder="Add operational context, contractor instructions, or client-facing update"
            onChange={(event) => setBody(event.target.value)}
          />
        </div>
      </div>

      {error ? <p className="text-sm text-rose-600">{error}</p> : null}
      {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}

      <Button type="submit" disabled={isPending}>
        {isPending ? "Saving..." : "Add note"}
      </Button>
    </form>
  );
}
