"use client";

import type { ReactNode } from "react";
import { useState, useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { workOrderSchema, type WorkOrderFormValues } from "@/features/work-orders/schema";

export function WorkOrderForm({ defaultClientId }: { defaultClientId?: string }) {
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const form = useForm<WorkOrderFormValues>({
    resolver: zodResolver(workOrderSchema),
    defaultValues: {
      orderNumber: "WO-NEW-100",
      clientId: defaultClientId ?? "clt_atlas_demo",
      serviceType: "INITIAL_SECURE",
      priority: "HIGH",
      status: "IMPORTED",
      address1: "100 New Assignment Ave",
      city: "Columbus",
      stateCode: "OH",
      postalCode: "43004",
      instructions: "Initial secure order scaffold with full required photo set."
    }
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Work order intake</CardTitle>
        <CardDescription>Use the same validation contract in the importer flow and protected API routes.</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="grid gap-4"
          onSubmit={form.handleSubmit((values) => {
            startTransition(async () => {
              setMessage(null);
              const response = await fetch("/api/work-orders", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(values)
              });

              const payload = await response.json();
              setMessage(payload.message ?? "Saved.");
            });
          })}
        >
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Order number" error={form.formState.errors.orderNumber?.message}>
              <Input {...form.register("orderNumber")} />
            </Field>
            <Field label="Client ID" error={form.formState.errors.clientId?.message}>
              <Input {...form.register("clientId")} />
            </Field>
            <Field label="Service type" error={form.formState.errors.serviceType?.message}>
              <Input {...form.register("serviceType")} />
            </Field>
            <Field label="Priority" error={form.formState.errors.priority?.message}>
              <Input {...form.register("priority")} />
            </Field>
            <Field label="Status" error={form.formState.errors.status?.message}>
              <Input {...form.register("status")} />
            </Field>
            <Field label="Address" error={form.formState.errors.address1?.message}>
              <Input {...form.register("address1")} />
            </Field>
            <Field label="City" error={form.formState.errors.city?.message}>
              <Input {...form.register("city")} />
            </Field>
            <Field label="State" error={form.formState.errors.stateCode?.message}>
              <Input {...form.register("stateCode")} />
            </Field>
            <Field label="Postal code" error={form.formState.errors.postalCode?.message}>
              <Input {...form.register("postalCode")} />
            </Field>
          </div>
          <Field label="Instructions" error={form.formState.errors.instructions?.message}>
            <Textarea {...form.register("instructions")} />
          </Field>
          {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}
          <Button type="submit" disabled={isPending}>
            {isPending ? "Saving..." : "Create work order scaffold"}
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
