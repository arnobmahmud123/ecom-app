"use client";

import type { ReactNode } from "react";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { workOrderServiceTypes } from "@/features/work-orders/domain";
import {
  contractorServiceCategorySchema,
  type ContractorServiceCategoryFormValues
} from "@/features/contractors/schema";

export function ContractorServiceCategoryForm({ contractorId }: { contractorId: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const form = useForm<ContractorServiceCategoryFormValues>({
    resolver: zodResolver(contractorServiceCategorySchema),
    defaultValues: {
      serviceType: "INITIAL_SECURE",
      proficiency: 85,
      isPrimary: false
    }
  });

  return (
    <form
      className="space-y-4 rounded-2xl border border-border/80 bg-white/70 p-4"
      onSubmit={form.handleSubmit((values) => {
        startTransition(async () => {
          setMessage(null);
          setError(null);

          const response = await fetch(`/api/contractors/${contractorId}/service-categories`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify(values)
          });

          const payload = await response.json();

          if (!response.ok) {
            setError(payload.message ?? "Unable to save service category.");
            return;
          }

          setMessage(payload.message ?? "Service category saved.");
          router.refresh();
        });
      })}
    >
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_180px_180px]">
        <Field label="Service category" error={form.formState.errors.serviceType?.message}>
          <select
            className="flex h-10 w-full rounded-xl border border-border bg-white/80 px-3 py-2 text-sm shadow-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
            {...form.register("serviceType")}
          >
            {workOrderServiceTypes.map((serviceType) => (
              <option key={serviceType} value={serviceType}>
                {serviceType.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Proficiency" error={form.formState.errors.proficiency?.message}>
          <Input type="number" {...form.register("proficiency", { valueAsNumber: true })} />
        </Field>
        <label className="flex items-end gap-3 rounded-2xl border border-border/70 bg-white/70 px-4 py-3 text-sm">
          <input type="checkbox" className="h-4 w-4 rounded border-border" {...form.register("isPrimary")} />
          <span>Primary category</span>
        </label>
      </div>
      {error ? <p className="text-sm text-rose-600">{error}</p> : null}
      {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}
      <Button type="submit" size="sm" disabled={isPending}>
        {isPending ? "Saving..." : "Add service category"}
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
