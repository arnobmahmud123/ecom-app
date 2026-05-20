"use client";

import type { InputHTMLAttributes, ReactNode } from "react";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { contractorStatuses } from "@/features/contractors/domain";
import {
  contractorProfileSchema,
  type ContractorProfileFormValues
} from "@/features/contractors/schema";

export function ContractorProfileForm({
  contractorId,
  defaultValues
}: {
  contractorId: string;
  defaultValues: ContractorProfileFormValues;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const form = useForm<ContractorProfileFormValues>({
    resolver: zodResolver(contractorProfileSchema),
    defaultValues
  });

  return (
    <form
      className="space-y-4 rounded-2xl border border-border/80 bg-white/70 p-4"
      onSubmit={form.handleSubmit((values) => {
        startTransition(async () => {
          setMessage(null);
          setError(null);

          const response = await fetch(`/api/contractors/${contractorId}`, {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify(values)
          });

          const payload = await response.json();

          if (!response.ok) {
            setError(payload.message ?? "Unable to update contractor profile.");
            return;
          }

          setMessage(payload.message ?? "Contractor profile updated.");
          router.refresh();
        });
      })}
    >
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Field label="Company" error={form.formState.errors.companyName?.message}>
          <Input {...form.register("companyName")} />
        </Field>
        <Field label="Contact" error={form.formState.errors.contactName?.message}>
          <Input {...form.register("contactName")} />
        </Field>
        <Field label="Email" error={form.formState.errors.email?.message}>
          <Input type="email" {...form.register("email")} />
        </Field>
        <Field label="Phone" error={form.formState.errors.phone?.message}>
          <Input {...form.register("phone")} />
        </Field>
        <Field label="Status" error={form.formState.errors.status?.message}>
          <select
            className="flex h-10 w-full rounded-xl border border-border bg-white/80 px-3 py-2 text-sm shadow-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
            {...form.register("status")}
          >
            {contractorStatuses.map((status) => (
              <option key={status} value={status}>
                {status.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </Field>
        <Field label="City" error={form.formState.errors.city?.message}>
          <Input {...form.register("city")} />
        </Field>
        <Field label="State" error={form.formState.errors.stateCode?.message}>
          <Input maxLength={2} {...form.register("stateCode")} />
        </Field>
        <Field label="Postal code" error={form.formState.errors.postalCode?.message}>
          <Input {...form.register("postalCode")} />
        </Field>
        <Field label="Score" error={form.formState.errors.score?.message}>
          <Input type="number" {...form.register("score", { valueAsNumber: true })} />
        </Field>
        <Field label="Rating" error={form.formState.errors.ratingAverage?.message}>
          <Input step="0.1" type="number" {...form.register("ratingAverage", { valueAsNumber: true })} />
        </Field>
        <Field label="Rating count" error={form.formState.errors.ratingCount?.message}>
          <Input type="number" {...form.register("ratingCount", { valueAsNumber: true })} />
        </Field>
        <Field label="Turnaround hours" error={form.formState.errors.averageTurnaroundHours?.message}>
          <Input
            type="number"
            {...form.register("averageTurnaroundHours", {
              setValueAs: (value) => (value === "" ? undefined : Number(value))
            })}
          />
        </Field>
        <Field label="On-time %" error={form.formState.errors.onTimeRate?.message}>
          <Input type="number" {...form.register("onTimeRate", { valueAsNumber: true })} />
        </Field>
        <Field label="QC pass %" error={form.formState.errors.qcPassRate?.message}>
          <Input type="number" {...form.register("qcPassRate", { valueAsNumber: true })} />
        </Field>
        <Field label="Callback %" error={form.formState.errors.callbackRate?.message}>
          <Input type="number" {...form.register("callbackRate", { valueAsNumber: true })} />
        </Field>
        <Field label="Max active assignments" error={form.formState.errors.maxActiveAssignments?.message}>
          <Input type="number" {...form.register("maxActiveAssignments", { valueAsNumber: true })} />
        </Field>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <Toggle label="Preferred vendor" {...form.register("isPreferred")} />
        <Toggle label="Accepts rush work" {...form.register("acceptsRushOrders")} />
        <Toggle label="Accepts occupied work" {...form.register("acceptsOccupiedProperties")} />
      </div>

      {error ? <p className="text-sm text-rose-600">{error}</p> : null}
      {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}

      <Button type="submit" disabled={isPending}>
        {isPending ? "Saving..." : "Save profile"}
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

function Toggle({
  label,
  ...props
}: {
  label: string;
} & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex items-center gap-3 rounded-2xl border border-border/70 bg-white/70 px-4 py-3 text-sm">
      <input type="checkbox" className="h-4 w-4 rounded border-border" {...props} />
      <span>{label}</span>
    </label>
  );
}
