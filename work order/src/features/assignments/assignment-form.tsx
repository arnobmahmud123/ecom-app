"use client";

import type { ReactNode } from "react";
import { useState, useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { assignmentSchema, type AssignmentFormValues } from "@/features/assignments/schema";
import type { AssignmentCandidate } from "@/server/contractors";
import { StatusBadge } from "@/components/shared/status-badge";

export function AssignmentForm({
  workOrderId,
  candidates
}: {
  workOrderId: string;
  candidates: AssignmentCandidate[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const eligibleCandidates = candidates.filter((candidate) => candidate.eligibility.eligible);
  const form = useForm<AssignmentFormValues>({
    resolver: zodResolver(assignmentSchema),
    defaultValues: {
      contractorId: eligibleCandidates[0]?.id ?? candidates[0]?.id ?? "",
      dueAt: "2026-03-18T12:00",
      message: "Assigning preferred vendor for rush secure order."
    }
  });
  const selectedCandidate =
    candidates.find((candidate) => candidate.id === form.watch("contractorId")) ?? null;

  if (candidates.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Assign or reassign</CardTitle>
          <CardDescription>No contractor candidates matched this work order state.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Assign or reassign</CardTitle>
        <CardDescription>Coordinator-only assignment flow with contractor eligibility checks enforced server-side.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form
          className="space-y-4"
          onSubmit={form.handleSubmit((values) => {
            startTransition(async () => {
              setMessage(null);
              setError(null);
              const response = await fetch(`/api/work-orders/${workOrderId}/assignments`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(values)
              });

              const payload = await response.json();

              if (!response.ok) {
                setError(payload.message ?? "Assignment failed.");
                return;
              }

              setMessage(payload.message ?? "Assignment queued.");
              router.refresh();
            });
          })}
        >
          <Field label="Contractor" error={form.formState.errors.contractorId?.message}>
            <select
              className="flex h-10 w-full rounded-xl border border-border bg-white/80 px-3 py-2 text-sm shadow-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
              {...form.register("contractorId")}
            >
              {candidates.map((candidate) => (
                <option key={candidate.id} value={candidate.id} disabled={!candidate.eligibility.eligible}>
                  {candidate.companyName}
                  {candidate.eligibility.eligible ? "" : " (blocked)"}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Due at" error={form.formState.errors.dueAt?.message}>
            <Input type="datetime-local" {...form.register("dueAt")} />
          </Field>
          <Field label="Dispatch note" error={form.formState.errors.message?.message}>
            <Input {...form.register("message")} />
          </Field>
          {selectedCandidate ? (
            <div className="rounded-2xl border border-border/70 bg-white/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-medium">{selectedCandidate.companyName}</p>
                  <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
                    {selectedCandidate.activeAssignments}/{selectedCandidate.maxActiveAssignments} active assignments
                  </p>
                </div>
                <StatusBadge value={selectedCandidate.eligibility.eligible ? "ACTIVE" : "ON_HOLD"} />
              </div>
              <div className="mt-3 flex flex-wrap gap-3 text-xs uppercase tracking-[0.16em] text-muted-foreground">
                <span>Score {selectedCandidate.score}</span>
                <span>Rating {selectedCandidate.ratingAverage.toFixed(1)} / 5</span>
                <span>On-time {selectedCandidate.onTimeRate}%</span>
              </div>
              <div className="mt-3 space-y-2 text-sm text-muted-foreground">
                {selectedCandidate.eligibility.reasons.length === 0 ? (
                  <p>Eligible with no warnings.</p>
                ) : (
                  selectedCandidate.eligibility.reasons.map((reason) => (
                    <p key={`${selectedCandidate.id}-${reason.code}`}>
                      {reason.severity.toUpperCase()}: {reason.message}
                    </p>
                  ))
                )}
              </div>
            </div>
          ) : null}
          {error ? <p className="text-sm text-rose-600">{error}</p> : null}
          {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}
          <Button type="submit" disabled={isPending || !selectedCandidate?.eligibility.eligible}>
            {isPending ? "Submitting..." : "Submit assignment"}
          </Button>
        </form>

        <div className="space-y-3">
          {candidates.map((candidate) => (
            <div key={candidate.id} className="rounded-2xl border border-border/70 bg-white/70 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-medium">{candidate.companyName}</p>
                  <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
                    {candidate.serviceCategories.map((item) => item.serviceType.replaceAll("_", " ")).join(", ")}
                  </p>
                </div>
                <StatusBadge value={candidate.eligibility.eligible ? "ACTIVE" : "ON_HOLD"} />
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                {candidate.coverageAreas.map((area) => area.stateCode).join(", ")} • Score {candidate.score} • Rating{" "}
                {candidate.ratingAverage.toFixed(1)}
              </p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function Field({
  label,
  error,
  children
}: {
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      {children}
      {error ? <p className="text-xs text-rose-600">{error}</p> : null}
    </div>
  );
}
