"use client";

import type { ReactNode } from "react";
import { useState, useTransition } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { bidSchema, type BidFormValues } from "@/features/bids/schema";
import { calculateBidAmountFromLineItems } from "@/features/bids/domain";
import type { BidCreateOption } from "@/server/bids";
import { formatCurrency } from "@/lib/utils";

type BidFormProps = {
  options: BidCreateOption[];
  title?: string;
  description?: string;
  submitLabel?: string;
  defaultWorkOrderId?: string;
  defaultParentBidId?: string;
  defaultType?: "INITIAL" | "SUPPLEMENT" | "REBID";
  defaultReason?: string;
};

export function BidForm({
  options,
  title = "Submit bid",
  description = "Create an initial bid or supplement against an assigned work order.",
  submitLabel = "Submit bid",
  defaultWorkOrderId,
  defaultParentBidId,
  defaultType = "INITIAL",
  defaultReason
}: BidFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const typeOptions = defaultParentBidId ? ["REBID"] : ["INITIAL", "SUPPLEMENT"];
  const form = useForm<BidFormValues>({
    resolver: zodResolver(bidSchema),
    defaultValues: {
      workOrderId: defaultWorkOrderId ?? options[0]?.workOrderId ?? "",
      type: defaultParentBidId ? "REBID" : defaultType,
      parentBidId: defaultParentBidId,
      reason:
        defaultReason ??
        (defaultParentBidId
          ? "Rebid submitted with updated line items and pricing support."
          : "Bid submitted for review."),
      lineItems: [
        {
          lineCode: defaultParentBidId ? "REBID" : "LINE1",
          description: defaultParentBidId ? "Updated rebid line item" : "Primary scope item",
          quantity: 1,
          unitPriceCents: defaultParentBidId ? 10000 : 25000
        }
      ]
    }
  });
  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "lineItems"
  });
  const selectedType = form.watch("type");
  const selectedWorkOrderId = form.watch("workOrderId");
  const selectedWorkOrder = options.find((option) => option.workOrderId === selectedWorkOrderId) ?? null;
  const lineItems = form.watch("lineItems");
  const amountCents = calculateBidAmountFromLineItems(
    lineItems.map((item) => ({
      quantity: Number(item.quantity) || 0,
      unitPriceCents: Number(item.unitPriceCents) || 0
    }))
  );
  const requiresClientApproval =
    selectedWorkOrder?.thresholdAmountCents !== null &&
    selectedWorkOrder?.thresholdAmountCents !== undefined &&
    amountCents > selectedWorkOrder.thresholdAmountCents;
  const helpText = !selectedWorkOrder
    ? "Select a work order to see threshold and contractor context."
    : selectedWorkOrder.thresholdAmountCents === null
      ? `${selectedWorkOrder.contractorName} is assigned. This client has no configured bid threshold.`
      : `${selectedWorkOrder.contractorName} is assigned. Threshold snapshot: ${formatCurrency(
          selectedWorkOrder.thresholdAmountCents / 100
        )}.`;

  if (options.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <CardDescription>No assigned work orders are available for bid submission.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form
          className="space-y-4"
          onSubmit={form.handleSubmit((values) => {
            startTransition(async () => {
              setMessage(null);
              setError(null);

              const response = await fetch("/api/bids", {
                method: "POST",
                headers: {
                  "Content-Type": "application/json"
                },
                body: JSON.stringify(values)
              });

              const payload = await response.json();

              if (!response.ok) {
                setError(payload.message ?? "Unable to submit bid.");
                return;
              }

              setMessage(payload.message ?? "Bid submitted.");
              form.reset({
                workOrderId: defaultWorkOrderId ?? selectedWorkOrderId,
                type: defaultParentBidId ? "REBID" : defaultType,
                parentBidId: defaultParentBidId,
                reason: defaultReason ?? (defaultParentBidId ? "Rebid submitted with updated line items and pricing support." : "Bid submitted for review."),
                lineItems: [
                  {
                    lineCode: defaultParentBidId ? "REBID" : "LINE1",
                    description: defaultParentBidId ? "Updated rebid line item" : "Primary scope item",
                    quantity: 1,
                    unitPriceCents: defaultParentBidId ? 10000 : 25000
                  }
                ]
              });
              router.refresh();
            });
          })}
        >
          {defaultWorkOrderId ? (
            <div className="rounded-2xl border border-border/70 bg-white/70 p-4">
              <p className="font-medium">{selectedWorkOrder?.orderNumber ?? "Selected work order"}</p>
              <p className="mt-1 text-sm text-muted-foreground">{helpText}</p>
            </div>
          ) : (
            <Field label="Work order" error={form.formState.errors.workOrderId?.message}>
              <select
                className="flex h-10 w-full rounded-xl border border-border bg-white/80 px-3 py-2 text-sm shadow-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
                {...form.register("workOrderId")}
              >
                {options.map((option) => (
                  <option key={option.workOrderId} value={option.workOrderId}>
                    {option.orderNumber} • {option.clientName}
                  </option>
                ))}
              </select>
            </Field>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Bid type" error={form.formState.errors.type?.message}>
              <select
                className="flex h-10 w-full rounded-xl border border-border bg-white/80 px-3 py-2 text-sm shadow-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
                {...form.register("type")}
                disabled={Boolean(defaultParentBidId)}
              >
                {typeOptions.map((type) => (
                  <option key={type} value={type}>
                    {type.replaceAll("_", " ")}
                  </option>
                ))}
              </select>
            </Field>
            {defaultParentBidId || selectedType === "REBID" ? (
              <Field label="Parent bid" error={form.formState.errors.parentBidId?.message}>
                <Input
                  {...form.register("parentBidId")}
                  placeholder={defaultParentBidId ? defaultParentBidId : "Required for rebids"}
                  disabled={Boolean(defaultParentBidId)}
                />
              </Field>
            ) : (
              <div className="rounded-2xl border border-dashed border-border/70 bg-white/60 p-4 text-sm text-muted-foreground">
                Parent bid link is only used for rebids.
              </div>
            )}
          </div>

          <Field label="Reason" error={form.formState.errors.reason?.message}>
            <Textarea {...form.register("reason")} />
          </Field>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-medium">Bid items</p>
                <p className="text-sm text-muted-foreground">
                  Build the total from line items. Amount and threshold decisions are calculated server-side.
                </p>
              </div>
              <Button
                type="button"
                variant="secondary"
                onClick={() =>
                  append({
                    lineCode: `LINE${fields.length + 1}`,
                    description: "Additional scope item",
                    quantity: 1,
                    unitPriceCents: 10000
                  })
                }
              >
                Add item
              </Button>
            </div>

            {fields.map((field, index) => (
              <div key={field.id} className="rounded-2xl border border-border/70 bg-white/70 p-4">
                <div className="grid gap-4 md:grid-cols-[1fr_2fr_100px_140px]">
                  <Field label="Code" error={form.formState.errors.lineItems?.[index]?.lineCode?.message}>
                    <Input {...form.register(`lineItems.${index}.lineCode`)} />
                  </Field>
                  <Field label="Description" error={form.formState.errors.lineItems?.[index]?.description?.message}>
                    <Input {...form.register(`lineItems.${index}.description`)} />
                  </Field>
                  <Field label="Qty" error={form.formState.errors.lineItems?.[index]?.quantity?.message}>
                    <Input type="number" min={1} {...form.register(`lineItems.${index}.quantity`)} />
                  </Field>
                  <Field label="Unit (cents)" error={form.formState.errors.lineItems?.[index]?.unitPriceCents?.message}>
                    <Input type="number" min={1} {...form.register(`lineItems.${index}.unitPriceCents`)} />
                  </Field>
                </div>
                <div className="mt-3 flex items-center justify-between gap-3 text-sm">
                  <p className="text-muted-foreground">
                    Line total:{" "}
                    {formatCurrency(
                      (((Number(lineItems[index]?.quantity) || 0) * (Number(lineItems[index]?.unitPriceCents) || 0)) || 0) /
                        100
                    )}
                  </p>
                  {fields.length > 1 ? (
                    <Button type="button" variant="ghost" onClick={() => remove(index)}>
                      Remove
                    </Button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-border/70 bg-white/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-medium">Workflow preview</p>
                <p className="text-sm text-muted-foreground">{helpText}</p>
              </div>
              <p className="text-xl font-semibold">{formatCurrency(amountCents / 100)}</p>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">
              {requiresClientApproval
                ? "This bid exceeds the client threshold and will move to client submission after internal approval."
                : "This bid can finalize after internal approval unless operations escalates it manually."}
            </p>
          </div>

          {error ? <p className="text-sm text-rose-600">{error}</p> : null}
          {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}
          <Button type="submit" disabled={isPending}>
            {isPending ? "Submitting..." : submitLabel}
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
