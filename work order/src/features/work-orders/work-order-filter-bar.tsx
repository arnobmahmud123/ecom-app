"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Bot, CirclePlus, FileUp, Filter, RotateCcw, Save, Search } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  createEmptyWorkOrderFilters,
  isWorkOrderServiceType,
  serializeWorkOrderFilters,
  toggleListFilter,
  workOrderBidStatuses,
  workOrderInvoiceStatuses,
  workOrderPriorities,
  workOrderStatuses,
  type WorkOrderBidStatus,
  type WorkOrderFilters,
  type WorkOrderInvoiceStatus,
  type WorkOrderPriority,
  type WorkOrderStatus
} from "@/features/work-orders/domain";
import { cn } from "@/lib/utils";
import type { WorkOrderListResult, WorkOrderListSummary, WorkOrderSavedViewOption } from "@/server/work-orders";

type WorkOrderFilterBarProps = {
  filters: WorkOrderFilters;
  summary: WorkOrderListSummary;
  facets: WorkOrderListResult["facets"];
  savedViews: WorkOrderSavedViewOption[];
};

const trackerTabs = [
  { id: "all", label: "All Work Orders" },
  { id: "completion", label: "WO Completion Tracker" },
  { id: "new-contractor", label: "New Contractor Tracker" },
  { id: "qc", label: "QC Queue" },
  { id: "awaiting-client", label: "Awaiting Client" },
  { id: "invoice-ready", label: "Invoice Ready" }
] as const;

const summaryCards: Array<{
  key: keyof WorkOrderListSummary;
  label: string;
  tone: "default" | "info" | "warning" | "danger" | "success";
  apply?: (filters: WorkOrderFilters) => WorkOrderFilters;
}> = [
  {
    key: "open",
    label: "Open",
    tone: "default",
    apply: (filters) => ({ ...filters, page: 1, queue: "open", viewId: undefined })
  },
  {
    key: "unassigned",
    label: "Unassigned",
    tone: "info",
    apply: (filters) => ({ ...filters, page: 1, assignment: "unassigned", viewId: undefined })
  },
  {
    key: "assigned",
    label: "Assigned",
    tone: "info",
    apply: (filters) => ({ ...filters, page: 1, assignment: "assigned", viewId: undefined })
  },
  {
    key: "fieldComplete",
    label: "Field Complete",
    tone: "warning",
    apply: (filters) => ({
      ...filters,
      page: 1,
      viewId: undefined,
      statuses: ["SUBMITTED", "QC_REVIEW", "QC_APPROVED", "CLIENT_SUBMITTED", "COMPLETED"]
    })
  },
  {
    key: "officeApproved",
    label: "Office Approved",
    tone: "warning",
    apply: (filters) => ({
      ...filters,
      page: 1,
      viewId: undefined,
      statuses: ["QC_APPROVED", "CLIENT_SUBMITTED", "COMPLETED"]
    })
  },
  {
    key: "sentToClient",
    label: "Sent to Client",
    tone: "info",
    apply: (filters) => ({ ...filters, page: 1, viewId: undefined, statuses: ["CLIENT_SUBMITTED"] })
  },
  {
    key: "closed",
    label: "Closed",
    tone: "success",
    apply: (filters) => ({ ...filters, page: 1, viewId: undefined, statuses: ["COMPLETED"] })
  },
  {
    key: "cancelled",
    label: "Cancelled",
    tone: "danger",
    apply: (filters) => ({ ...filters, page: 1, viewId: undefined, statuses: ["CANCELLED"] })
  },
  {
    key: "overdue",
    label: "Overdue",
    tone: "danger",
    apply: (filters) => ({
      ...filters,
      page: 1,
      viewId: undefined,
      dueTo: new Date().toISOString().slice(0, 10),
      queue: "open"
    })
  }
];

export function WorkOrderFilterBar({
  filters,
  summary,
  facets,
  savedViews
}: WorkOrderFilterBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();
  const [draft, setDraft] = useState<WorkOrderFilters>(filters);

  useEffect(() => {
    setDraft(filters);
  }, [filters]);

  const filterSummary = useMemo(() => buildFilterSummary(filters), [filters]);

  const navigate = (next: WorkOrderFilters) => {
    const queryString = serializeWorkOrderFilters(next);
    startTransition(() => {
      router.push(queryString ? `${pathname}?${queryString}` : pathname);
    });
  };

  const applyDraft = () => {
    navigate({
      ...draft,
      page: 1
    });
  };

  const resetFilters = () => {
    startTransition(() => router.push(pathname));
  };

  return (
    <div className="sticky top-4 z-20 space-y-4 rounded-[2rem] border border-border/70 bg-[linear-gradient(180deg,rgba(255,255,255,0.96),rgba(248,250,252,0.95))] p-4 shadow-[0_24px_80px_-48px_rgba(15,23,42,0.45)] backdrop-blur">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-sky-700">Operations Queue</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">Work Orders</h1>
          <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
            High-speed dispatch, QC, invoicing, and client-delivery queue for national preservation work.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <Link href="/work-orders/new">
              <CirclePlus className="h-4 w-4" />
              Create Work Order
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/work-orders/import">
              <FileUp className="h-4 w-4" />
              Import Orders
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/work-orders/auto-import">
              <Bot className="h-4 w-4" />
              Auto Import
            </Link>
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {trackerTabs.map((tab) => (
          <Button
            key={tab.id}
            type="button"
            size="sm"
            variant={filters.tracker === tab.id ? "default" : "ghost"}
            onClick={() =>
              navigate({
                ...createEmptyWorkOrderFilters(),
                tracker: tab.id,
                page: 1
              })
            }
          >
            {tab.label}
          </Button>
        ))}
      </div>

      <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-9">
        {summaryCards.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => {
              if (item.apply) {
                navigate(item.apply(filters));
              }
            }}
            className={cn(
              "rounded-2xl border p-3 text-left transition hover:-translate-y-0.5",
              item.tone === "danger" && "border-rose-200 bg-rose-50 text-rose-700",
              item.tone === "warning" && "border-amber-200 bg-amber-50 text-amber-700",
              item.tone === "info" && "border-sky-200 bg-sky-50 text-sky-700",
              item.tone === "default" && "border-slate-200 bg-white text-slate-900",
              item.tone === "success" && "border-emerald-200 bg-emerald-50 text-emerald-700"
            )}
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] opacity-80">{item.label}</p>
            <p className="mt-2 text-xl font-semibold">{summary[item.key]}</p>
          </button>
        ))}
      </div>

      <Card className="border-border/70 bg-white/80 shadow-none">
        <CardContent className="space-y-4 p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-1 items-center gap-2 rounded-2xl border border-border bg-white px-3">
              <Search className="h-4 w-4 text-muted-foreground" />
              <Input
                value={draft.query ?? ""}
                onChange={(event) => setDraft((current) => ({ ...current, query: event.target.value }))}
                placeholder="Search order, address, client, contractor, coordinator, or IPL"
                className="border-0 bg-transparent shadow-none focus-visible:ring-0"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" variant="outline" onClick={applyDraft} disabled={isPending}>
                <Filter className="h-4 w-4" />
                Run Filters
              </Button>
              <Button type="button" variant="ghost" onClick={resetFilters} disabled={isPending}>
                <RotateCcw className="h-4 w-4" />
                Reset
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="info">{filterSummary}</Badge>
            {savedViews.map((view) => (
              <Button
                key={view.id}
                type="button"
                size="sm"
                variant={filters.viewId === view.id ? "default" : "outline"}
                onClick={() =>
                  navigate({
                    ...createEmptyWorkOrderFilters(),
                    viewId: view.id
                  })
                }
              >
                <Save className="h-3.5 w-3.5" />
                {view.name}
              </Button>
            ))}
          </div>

          <div className="grid gap-3 lg:grid-cols-4">
            <FilterSelect
              label="Client"
              value={draft.clientId ?? ""}
              onChange={(value) => setDraft((current) => ({ ...current, clientId: value || undefined }))}
              options={facets.clients.map((item) => ({ value: item.id, label: `${item.name} (${item.count})` }))}
            />
            <FilterSelect
              label="Contractor"
              value={draft.contractorId ?? ""}
              onChange={(value) => setDraft((current) => ({ ...current, contractorId: value || undefined }))}
              options={facets.contractors.map((item) => ({ value: item.id, label: `${item.name} (${item.count})` }))}
            />
            <FilterSelect
              label="Coordinator"
              value={draft.coordinatorId ?? ""}
              onChange={(value) => setDraft((current) => ({ ...current, coordinatorId: value || undefined }))}
              options={facets.coordinators.map((item) => ({ value: item.id, label: `${item.name} (${item.count})` }))}
            />
            <FilterSelect
              label="Work Type"
              value={draft.serviceType ?? ""}
              onChange={(value) =>
                setDraft((current) => ({
                  ...current,
                  serviceType: value && isWorkOrderServiceType(value) ? value : undefined
                }))
              }
              options={facets.serviceTypes.map((item) => ({ value: item.id, label: `${item.label} (${item.count})` }))}
            />
            <FilterSelect
              label="City"
              value={draft.city ?? ""}
              onChange={(value) => setDraft((current) => ({ ...current, city: value || undefined }))}
              options={facets.cities.map((item) => ({ value: item.id, label: `${item.label} (${item.count})` }))}
            />
            <FilterSelect
              label="State"
              value={draft.stateCode ?? ""}
              onChange={(value) => setDraft((current) => ({ ...current, stateCode: value || undefined }))}
              options={facets.states.map((item) => ({ value: item.id, label: `${item.label} (${item.count})` }))}
            />
            <FilterSelect
              label="Assignment"
              value={draft.assignment ?? ""}
              onChange={(value) =>
                setDraft((current) => ({
                  ...current,
                  assignment: value === "assigned" || value === "unassigned" ? value : undefined
                }))
              }
              options={[
                { value: "assigned", label: "Assigned" },
                { value: "unassigned", label: "Unassigned" }
              ]}
            />
            <FilterSelect
              label="Has Photos"
              value={
                typeof draft.hasPhotos === "boolean"
                  ? draft.hasPhotos
                    ? "true"
                    : "false"
                  : ""
              }
              onChange={(value) =>
                setDraft((current) => ({
                  ...current,
                  hasPhotos: value === "true" ? true : value === "false" ? false : undefined
                }))
              }
              options={[
                { value: "true", label: "Has photos" },
                { value: "false", label: "No photos" }
              ]}
            />
          </div>

          <div className="grid gap-3 lg:grid-cols-3">
            <DateField
              label="Due From"
              value={draft.dueFrom ?? ""}
              onChange={(value) => setDraft((current) => ({ ...current, dueFrom: value || undefined }))}
            />
            <DateField
              label="Due To"
              value={draft.dueTo ?? ""}
              onChange={(value) => setDraft((current) => ({ ...current, dueTo: value || undefined }))}
            />
            <FilterSelect
              label="Queue"
              value={draft.queue ?? ""}
              onChange={(value) =>
                setDraft((current) => ({
                  ...current,
                  queue:
                    value === "open" || value === "attention" || value === "completed"
                      ? value
                      : undefined
                }))
              }
              options={[
                { value: "open", label: "Open" },
                { value: "attention", label: "Needs Attention" },
                { value: "completed", label: "Completed" }
              ]}
            />
          </div>

          <ChipSection<WorkOrderStatus>
            label="Status"
            values={draft.statuses}
            options={workOrderStatuses}
            onToggle={(value) =>
              setDraft((current) => ({
                ...current,
                statuses: toggleListFilter(current.statuses, value)
              }))
            }
            renderLabel={(value) => value.replaceAll("_", " ")}
          />

          <ChipSection<WorkOrderPriority>
            label="Priority"
            values={draft.priorities}
            options={workOrderPriorities}
            onToggle={(value) =>
              setDraft((current) => ({
                ...current,
                priorities: toggleListFilter(current.priorities, value)
              }))
            }
          />

          <ChipSection<WorkOrderBidStatus>
            label="Bid Status"
            values={draft.bidStatuses}
            options={workOrderBidStatuses}
            onToggle={(value) =>
              setDraft((current) => ({
                ...current,
                bidStatuses: toggleListFilter(current.bidStatuses, value)
              }))
            }
            renderLabel={(value) => value.replaceAll("_", " ")}
          />

          <ChipSection<WorkOrderInvoiceStatus>
            label="Invoice Status"
            values={draft.invoiceStatuses}
            options={workOrderInvoiceStatuses}
            onToggle={(value) =>
              setDraft((current) => ({
                ...current,
                invoiceStatuses: toggleListFilter(current.invoiceStatuses, value)
              }))
            }
            renderLabel={(value) => value.replaceAll("_", " ")}
          />
        </CardContent>
      </Card>
    </div>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  options
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <label className="space-y-2 text-sm">
      <span className="font-medium text-slate-700">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="flex h-10 w-full rounded-xl border border-border bg-white px-3 py-2 text-sm shadow-sm outline-none transition focus:ring-2 focus:ring-ring"
      >
        <option value="">All</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function DateField({
  label,
  value,
  onChange
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="space-y-2 text-sm">
      <span className="font-medium text-slate-700">{label}</span>
      <input
        type="date"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="flex h-10 w-full rounded-xl border border-border bg-white px-3 py-2 text-sm shadow-sm outline-none transition focus:ring-2 focus:ring-ring"
      />
    </label>
  );
}

function ChipSection<T extends string>({
  label,
  values,
  options,
  onToggle,
  renderLabel
}: {
  label: string;
  values: readonly T[];
  options: readonly T[];
  onToggle: (value: T) => void;
  renderLabel?: (value: T) => string;
}) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-slate-700">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((value) => {
          const active = values.includes(value);

          return (
            <Button
              key={value}
              type="button"
              size="sm"
              variant={active ? "default" : "outline"}
              onClick={() => onToggle(value)}
            >
              {renderLabel ? renderLabel(value) : value}
            </Button>
          );
        })}
      </div>
    </div>
  );
}

function buildFilterSummary(filters: WorkOrderFilters) {
  const items: string[] = [];

  if (filters.viewId) {
    items.push("Saved view active");
  }

  if (filters.tracker !== "all") {
    items.push(filters.tracker.replaceAll("-", " "));
  }

  if (filters.query) {
    items.push(`Search: ${filters.query}`);
  }

  if (filters.statuses.length > 0) {
    items.push(`${filters.statuses.length} status`);
  }

  if (filters.priorities.length > 0) {
    items.push(`${filters.priorities.length} priority`);
  }

  if (filters.invoiceStatuses.length > 0) {
    items.push(`${filters.invoiceStatuses.length} invoice`);
  }

  if (filters.bidStatuses.length > 0) {
    items.push(`${filters.bidStatuses.length} bid`);
  }

  if (filters.clientId) {
    items.push("Client filtered");
  }

  if (filters.contractorId) {
    items.push("Contractor filtered");
  }

  if (filters.coordinatorId) {
    items.push("Coordinator filtered");
  }

  if (filters.assignment) {
    items.push(filters.assignment);
  }

  return items.length > 0 ? items.join(" • ") : "No filters applied";
}
