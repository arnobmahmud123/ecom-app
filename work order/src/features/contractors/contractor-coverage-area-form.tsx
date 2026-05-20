"use client";

import type { ReactNode } from "react";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  contractorCoverageAreaSchema,
  type ContractorCoverageAreaFormValues
} from "@/features/contractors/schema";

export function ContractorCoverageAreaForm({ contractorId }: { contractorId: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const form = useForm<ContractorCoverageAreaFormValues>({
    resolver: zodResolver(contractorCoverageAreaSchema),
    defaultValues: {
      stateCode: "OH",
      county: "",
      postalCode: ""
    }
  });

  return (
    <form
      className="space-y-4 rounded-2xl border border-border/80 bg-white/70 p-4"
      onSubmit={form.handleSubmit((values) => {
        startTransition(async () => {
          setMessage(null);
          setError(null);

          const response = await fetch(`/api/contractors/${contractorId}/coverage-areas`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify(values)
          });

          const payload = await response.json();

          if (!response.ok) {
            setError(payload.message ?? "Unable to add coverage area.");
            return;
          }

          form.reset({ stateCode: "OH", county: "", postalCode: "" });
          setMessage(payload.message ?? "Coverage area added.");
          router.refresh();
        });
      })}
    >
      <div className="grid gap-4 md:grid-cols-3">
        <Field label="State" error={form.formState.errors.stateCode?.message}>
          <Input maxLength={2} {...form.register("stateCode")} />
        </Field>
        <Field label="County" error={form.formState.errors.county?.message}>
          <Input {...form.register("county")} />
        </Field>
        <Field label="Postal code" error={form.formState.errors.postalCode?.message}>
          <Input {...form.register("postalCode")} />
        </Field>
      </div>
      {error ? <p className="text-sm text-rose-600">{error}</p> : null}
      {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}
      <Button type="submit" size="sm" disabled={isPending}>
        {isPending ? "Saving..." : "Add coverage area"}
      </Button>
    </form>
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
