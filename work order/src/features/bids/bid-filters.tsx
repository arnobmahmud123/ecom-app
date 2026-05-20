import type { ReactNode } from "react";
import Link from "next/link";

import { Input } from "@/components/ui/input";
import {
  bidClientSubmissionStatuses,
  bidInternalReviewStatuses,
  bidTypes,
  serializeBidFilters,
  toggleListFilter,
  type BidFilters
} from "@/features/bids/domain";

type BidFilterOptions = {
  filters: BidFilters;
};

export function BidFiltersPanel({ filters }: BidFilterOptions) {
  return (
    <div className="rounded-3xl border border-border/80 bg-white/80 p-4 shadow-sm">
      <form action="/bids" className="space-y-4">
        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_auto]">
          <Input name="q" defaultValue={filters.query} placeholder="Search by bid, work order, client, contractor, or reason" />
          <button
            type="submit"
            className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
          >
            Apply filters
          </button>
        </div>

        {filters.types.length > 0 ? <HiddenInput name="type" value={filters.types.join(",")} /> : null}
        {filters.statuses.length > 0 ? <HiddenInput name="status" value={filters.statuses.join(",")} /> : null}
        {filters.internalReviewStatuses.length > 0 ? <HiddenInput name="internal" value={filters.internalReviewStatuses.join(",")} /> : null}
        {filters.clientSubmissionStatuses.length > 0 ? <HiddenInput name="client" value={filters.clientSubmissionStatuses.join(",")} /> : null}
        {filters.queue ? <HiddenInput name="queue" value={filters.queue} /> : null}
      </form>

      <div className="mt-4 space-y-4 text-sm">
        <FilterSection title="Queue">
          <FilterChip href={withFilter(filters, { queue: "pending-review" })} active={filters.queue === "pending-review"} label="Pending review" />
          <FilterChip href={withFilter(filters, { queue: "awaiting-client" })} active={filters.queue === "awaiting-client"} label="Awaiting client" />
          <FilterChip href={withFilter(filters, { queue: "changes" })} active={filters.queue === "changes"} label="Changes / rejected" />
          <FilterChip href={withFilter(filters, { queue: "approved" })} active={filters.queue === "approved"} label="Approved" />
        </FilterSection>

        <FilterSection title="Type">
          {bidTypes.map((type) => (
            <FilterChip
              key={type}
              href={withFilter(filters, {
                types: toggleListFilter(filters.types, type)
              })}
              active={filters.types.includes(type)}
              label={type.replaceAll("_", " ")}
            />
          ))}
        </FilterSection>

        <FilterSection title="Internal review">
          {bidInternalReviewStatuses.map((status) => (
            <FilterChip
              key={status}
              href={withFilter(filters, {
                internalReviewStatuses: toggleListFilter(filters.internalReviewStatuses, status)
              })}
              active={filters.internalReviewStatuses.includes(status)}
              label={status.replaceAll("_", " ")}
            />
          ))}
        </FilterSection>

        <FilterSection title="Client submission">
          {bidClientSubmissionStatuses.map((status) => (
            <FilterChip
              key={status}
              href={withFilter(filters, {
                clientSubmissionStatuses: toggleListFilter(filters.clientSubmissionStatuses, status)
              })}
              active={filters.clientSubmissionStatuses.includes(status)}
              label={status.replaceAll("_", " ")}
            />
          ))}
        </FilterSection>

        <Link href="/bids" className="text-sm font-medium text-primary">
          Clear filters
        </Link>
      </div>
    </div>
  );
}

function FilterSection({
  title,
  children
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-2">
      <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">{title}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function FilterChip({
  href,
  active,
  label
}: {
  href: string;
  active: boolean;
  label: string;
}) {
  return (
    <Link
      href={href}
      className={`rounded-full border px-3 py-1.5 text-sm transition ${
        active
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-white/80 text-muted-foreground hover:border-primary/40 hover:text-foreground"
      }`}
    >
      {label}
    </Link>
  );
}

function HiddenInput({ name, value }: { name: string; value: string }) {
  return <input type="hidden" name={name} value={value} />;
}

function withFilter(filters: BidFilters, patch: Partial<BidFilters>) {
  const next: BidFilters = {
    ...filters,
    ...patch
  };

  if (patch.queue && patch.queue === filters.queue) {
    next.queue = undefined;
  }

  return serializeBidFilters(next);
}
