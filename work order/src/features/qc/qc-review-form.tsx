"use client";

import type { ReactNode } from "react";
import { useState, useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { qcReviewSchema, type QcReviewFormValues } from "@/features/qc/schema";

export function QcReviewForm() {
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const form = useForm<QcReviewFormValues>({
    resolver: zodResolver(qcReviewSchema),
    defaultValues: {
      status: "PASSED",
      score: 92,
      summary: "Photo package complete, labels consistent, and submission client-ready."
    }
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>QC review scaffold</CardTitle>
        <CardDescription>Captures QC disposition and checklist-ready summary.</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-4"
          onSubmit={form.handleSubmit((values) => {
            startTransition(async () => {
              setMessage(`Validated QC review with score ${values.score}.`);
            });
          })}
        >
          <Field label="Status" error={form.formState.errors.status?.message}>
            <Input {...form.register("status")} />
          </Field>
          <Field label="Score" error={form.formState.errors.score?.message}>
            <Input type="number" {...form.register("score")} />
          </Field>
          <Field label="Summary" error={form.formState.errors.summary?.message}>
            <Input {...form.register("summary")} />
          </Field>
          {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}
          <Button type="submit" disabled={isPending}>
            {isPending ? "Validating..." : "Validate QC payload"}
          </Button>
        </form>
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
