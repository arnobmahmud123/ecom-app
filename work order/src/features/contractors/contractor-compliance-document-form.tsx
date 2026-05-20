"use client";

import type { ReactNode } from "react";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  contractorDocumentStatuses,
  contractorDocumentTypes
} from "@/features/contractors/domain";
import {
  contractorComplianceDocumentSchema,
  type ContractorComplianceDocumentFormValues
} from "@/features/contractors/schema";

export function ContractorComplianceDocumentForm({ contractorId }: { contractorId: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const form = useForm<ContractorComplianceDocumentFormValues>({
    resolver: zodResolver(contractorComplianceDocumentSchema),
    defaultValues: {
      type: "INSURANCE",
      status: "VALID",
      fileName: "insurance-certificate.pdf",
      expiresAt: "",
      notes: ""
    }
  });

  return (
    <form
      className="space-y-4 rounded-2xl border border-border/80 bg-white/70 p-4"
      onSubmit={form.handleSubmit((values) => {
        startTransition(async () => {
          setMessage(null);
          setError(null);

          const response = await fetch(`/api/contractors/${contractorId}/compliance-documents`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify(values)
          });

          const payload = await response.json();

          if (!response.ok) {
            setError(payload.message ?? "Unable to save compliance document.");
            return;
          }

          setMessage(payload.message ?? "Compliance document saved.");
          router.refresh();
        });
      })}
    >
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Field label="Document type" error={form.formState.errors.type?.message}>
          <select
            className="flex h-10 w-full rounded-xl border border-border bg-white/80 px-3 py-2 text-sm shadow-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
            {...form.register("type")}
          >
            {contractorDocumentTypes.map((type) => (
              <option key={type} value={type}>
                {type.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Status" error={form.formState.errors.status?.message}>
          <select
            className="flex h-10 w-full rounded-xl border border-border bg-white/80 px-3 py-2 text-sm shadow-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
            {...form.register("status")}
          >
            {contractorDocumentStatuses.map((status) => (
              <option key={status} value={status}>
                {status.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </Field>
        <Field label="File name" error={form.formState.errors.fileName?.message}>
          <Input {...form.register("fileName")} />
        </Field>
        <Field label="Expires at" error={form.formState.errors.expiresAt?.message}>
          <Input type="date" {...form.register("expiresAt")} />
        </Field>
      </div>
      <Field label="Notes" error={form.formState.errors.notes?.message}>
        <Textarea {...form.register("notes")} />
      </Field>
      {error ? <p className="text-sm text-rose-600">{error}</p> : null}
      {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}
      <Button type="submit" size="sm" disabled={isPending}>
        {isPending ? "Saving..." : "Save compliance document"}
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
