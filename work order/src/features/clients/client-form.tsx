"use client";

import type { ReactNode } from "react";
import { useState, useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { clientSchema, type ClientFormValues } from "@/features/clients/schema";

export function ClientForm() {
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const form = useForm<ClientFormValues>({
    resolver: zodResolver(clientSchema),
    defaultValues: {
      code: "NEWCLI",
      name: "New Client",
      slug: "new-client",
      primaryContactEmail: "ops@newclient.demo",
      billingEmail: "billing@newclient.demo",
      requiresQc: true,
      defaultDueDays: 5
    }
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>New client scaffold</CardTitle>
        <CardDescription>Validates client metadata and posts to the protected API scaffold.</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="grid gap-4"
          onSubmit={form.handleSubmit((values) => {
            startTransition(async () => {
              setMessage(null);
              const response = await fetch("/api/clients", {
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
            <Field label="Code" error={form.formState.errors.code?.message}>
              <Input {...form.register("code")} />
            </Field>
            <Field label="Name" error={form.formState.errors.name?.message}>
              <Input {...form.register("name")} />
            </Field>
            <Field label="Slug" error={form.formState.errors.slug?.message}>
              <Input {...form.register("slug")} />
            </Field>
            <Field label="Default due days" error={form.formState.errors.defaultDueDays?.message}>
              <Input type="number" {...form.register("defaultDueDays")} />
            </Field>
            <Field label="Primary contact email" error={form.formState.errors.primaryContactEmail?.message}>
              <Input {...form.register("primaryContactEmail")} />
            </Field>
            <Field label="Billing email" error={form.formState.errors.billingEmail?.message}>
              <Input {...form.register("billingEmail")} />
            </Field>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="h-4 w-4 rounded border-border" {...form.register("requiresQc")} />
            Require QC before client delivery
          </label>
          {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}
          <Button type="submit" disabled={isPending}>
            {isPending ? "Saving..." : "Save client scaffold"}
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
