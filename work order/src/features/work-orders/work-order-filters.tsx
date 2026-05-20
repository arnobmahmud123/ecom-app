import type { ReactNode } from "react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  serializeWorkOrderFilters,
  toggleListFilter,
  type WorkOrderFilters,
  type WorkOrderPriority,
  type WorkOrderServiceType,
  type WorkOrderStatus
} from "@/features/work-orders/domain";

type WorkOrderFilterOptions = {
  filters: WorkOrderFilters;
  clients: { id: string; name: string; count: number }[];
  serviceTypes: { id: WorkOrderServiceType; label: string; count: number }[];
};

const spotlightStatuses: WorkOrderStatus[] = [
  "READY_TO_ASSIGN",
  "REBID_REQUIRED",
  "REVISION_REQUIRED",
  "QC_REVIEW",
  "COMPLETED"
];

const priorityOptions: WorkOrderPriority[] = ["EMERGENCY", "RUSH", "HIGH", "MEDIUM", "LOW"];

export function WorkOrderFiltersPanel({ filters, clients, serviceTypes }: WorkOrderFilterOptions) {
  return (
    <Card>
      <CardContent className="space-y-5 p-5">
        <form action="/work-orders" className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto]">
          <Input
            name="q"
            defaultValue={filters.query}
            placeholder="Search by order, address, client, or contractor"
          />
          <Button type="submit">Apply search</Button>

          {filters.statuses.length > 0 ? <HiddenInput name="status" value={filters.statuses.join(",")} /> : null}
          {filters.priorities.length > 0 ? <HiddenInput name="priority" value={filters.priorities.join(",")} /> : null}
          {filters.clientId ? <HiddenInput name="client" value={filters.clientId} /> : null}
          {filters.serviceType ? <HiddenInput name="service" value={filters.serviceType} /> : null}
          {filters.assignment ? <HiddenInput name="assignment" value={filters.assignment} /> : null}
          {filters.queue ? <HiddenInput name="queue" value={filters.queue} /> : null}
        </form>

        <FilterSection label="Queue">
          <FilterLink
            href={withFilter(filters, { queue: "open" })}
            active={filters.queue === "open"}
            label="Open"
          />
          <FilterLink
            href={withFilter(filters, { queue: "attention" })}
            active={filters.queue === "attention"}
            label="Needs attention"
          />
          <FilterLink
            href={withFilter(filters, { queue: "completed" })}
            active={filters.queue === "completed"}
            label="Completed"
          />
          <FilterLink
            href={withFilter(filters, { assignment: "assigned" })}
            active={filters.assignment === "assigned"}
            label="Assigned"
          />
          <FilterLink
            href={withFilter(filters, { assignment: "unassigned" })}
            active={filters.assignment === "unassigned"}
            label="Unassigned"
          />
        </FilterSection>

        <FilterSection label="Status">
          {spotlightStatuses.map((status) => (
            <FilterLink
              key={status}
              href={withFilter(filters, {
                statuses: toggleListFilter(filters.statuses, status)
              })}
              active={filters.statuses.includes(status)}
              label={status.replaceAll("_", " ")}
            />
          ))}
        </FilterSection>

        <FilterSection label="Priority">
          {priorityOptions.map((priority) => (
            <FilterLink
              key={priority}
              href={withFilter(filters, {
                priorities: toggleListFilter(filters.priorities, priority)
              })}
              active={filters.priorities.includes(priority)}
              label={priority}
            />
          ))}
        </FilterSection>

        <FilterSection label="Client">
          {clients.map((client) => (
            <FilterLink
              key={client.id}
              href={withFilter(filters, {
                clientId: filters.clientId === client.id ? undefined : client.id
              })}
              active={filters.clientId === client.id}
              label={`${client.name} (${client.count})`}
            />
          ))}
        </FilterSection>

        <FilterSection label="Service">
          {serviceTypes.map((serviceType) => (
            <FilterLink
              key={serviceType.id}
              href={withFilter(filters, {
                serviceType: filters.serviceType === serviceType.id ? undefined : serviceType.id
              })}
              active={filters.serviceType === serviceType.id}
              label={`${serviceType.label} (${serviceType.count})`}
            />
          ))}
        </FilterSection>

        <div className="flex flex-wrap items-center gap-3">
          <Button asChild variant="outline">
            <Link href="/work-orders">Clear filters</Link>
          </Button>
          <p className="text-sm text-muted-foreground">
            Filters are URL-backed so queue views are shareable and test-friendly.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

function FilterSection({
  label,
  children
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-2">
      <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">{label}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function FilterLink({
  href,
  active,
  label
}: {
  href: string;
  active: boolean;
  label: string;
}) {
  return (
    <Button asChild size="sm" variant={active ? "default" : "outline"}>
      <Link href={href}>{label}</Link>
    </Button>
  );
}

function HiddenInput({ name, value }: { name: string; value: string }) {
  return <input type="hidden" name={name} value={value} />;
}

function withFilter(filters: WorkOrderFilters, patch: Partial<WorkOrderFilters>) {
  const next: WorkOrderFilters = {
    ...filters,
    ...patch
  };

  if (patch.queue && patch.queue === filters.queue) {
    next.queue = undefined;
  }

  if (patch.assignment && patch.assignment === filters.assignment) {
    next.assignment = undefined;
  }

  const queryString = serializeWorkOrderFilters(next);

  return queryString ? `/work-orders?${queryString}` : "/work-orders";
}
