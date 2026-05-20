"use client";

import Link from "next/link";
import { format } from "date-fns";
import {
  Ban,
  CircleDollarSign,
  Copy,
  History,
  ListTodo,
  MapPinned,
  MessagesSquare,
  Pencil,
  Printer,
  Repeat,
  ScrollText
} from "lucide-react";

import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { WorkOrderDetail } from "@/server/work-orders";

type WorkOrderCaseHeaderProps = {
  workOrder: WorkOrderDetail;
  canEdit: boolean;
  canAssign: boolean;
  canManageBids: boolean;
  canManageAccounting: boolean;
  canManageTasks?: boolean;
  canViewPropertyHistory?: boolean;
  onEdit?: () => void;
  onPrint?: () => void;
  onDuplicate?: () => void;
  onAddTask?: () => void;
  onReassign?: () => void;
  onMessages?: () => void;
  onPropertyHistory?: () => void;
  onCreateBid?: () => void;
  onCreateInvoice?: () => void;
  onArchiveCancel?: () => void;
};

export function WorkOrderCaseHeader({
  workOrder,
  canEdit,
  canAssign,
  canManageBids,
  canManageAccounting,
  canManageTasks = false,
  canViewPropertyHistory = false,
  onEdit,
  onPrint,
  onDuplicate,
  onAddTask,
  onReassign,
  onMessages,
  onPropertyHistory,
  onCreateBid,
  onCreateInvoice,
  onArchiveCancel
}: WorkOrderCaseHeaderProps) {
  const mapHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${workOrder.address1}, ${workOrder.city}, ${workOrder.stateCode} ${workOrder.postalCode}`
  )}`;

  return (
    <div className="space-y-4">
      <Card className="sticky top-2 z-20 border-border/80 bg-white/95 shadow-lg backdrop-blur md:top-4">
        <CardContent className="space-y-4 p-4">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="info">Case File</Badge>
                <StatusBadge value={workOrder.status} />
                <StatusBadge value={workOrder.priority} />
                <StatusBadge value={workOrder.bidStatus} />
                <StatusBadge value={workOrder.invoiceStatus} />
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <h1 className="text-xl font-semibold tracking-tight">{workOrder.orderNumber}</h1>
                <p className="text-sm text-muted-foreground">{workOrder.clientName}</p>
                <p className="text-sm text-muted-foreground">
                  {workOrder.contractor?.companyName ?? "Unassigned contractor"}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <QuickAction icon={Pencil} label="Edit" enabled={canEdit} onClick={onEdit} />
              <QuickAction icon={Printer} label="Print" enabled onClick={onPrint} />
              <QuickAction icon={Copy} label="Duplicate" enabled={canEdit} onClick={onDuplicate} />
              <QuickAction icon={ListTodo} label="Add task" enabled={canManageTasks} onClick={onAddTask} />
              <QuickAction icon={Repeat} label="Reassign" enabled={canAssign} onClick={onReassign} />
              <Button asChild size="sm" variant="outline">
                <Link href={mapHref} target="_blank" rel="noreferrer">
                  <MapPinned className="h-4 w-4" />
                  Map
                </Link>
              </Button>
              <QuickAction icon={MessagesSquare} label="Messages" enabled onClick={onMessages} />
              <QuickAction icon={History} label="Property history" enabled={canViewPropertyHistory} onClick={onPropertyHistory} />
              <QuickAction icon={ScrollText} label="Create bid" enabled={canManageBids} onClick={onCreateBid} />
              <QuickAction
                icon={CircleDollarSign}
                label="Create invoice"
                enabled={canManageAccounting}
                onClick={onCreateInvoice}
              />
              <QuickAction icon={Ban} label="Archive / cancel" enabled={canEdit} onClick={onArchiveCancel} />
            </div>
          </div>

          <div className="grid gap-2 md:grid-cols-4 xl:grid-cols-6">
            <SummaryPill label="Work Type" value={workOrder.serviceType.replaceAll("_", " ")} />
            <SummaryPill label="Due" value={formatDate(workOrder.clientDueDate)} />
            <SummaryPill label="ETA" value={formatDate(workOrder.etaAt ?? workOrder.contractorDueDate)} />
            <SummaryPill label="Coordinator" value={workOrder.coordinatorName ?? "Unassigned"} />
            <SummaryPill label="Address" value={`${workOrder.city}, ${workOrder.stateCode}`} />
            <SummaryPill label="Property Ref" value={workOrder.propertyReference ?? "Pending"} />
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/80 bg-white/90 shadow-sm">
        <CardContent className="space-y-5 p-5">
          <div className="space-y-3">
            <p className="text-xs uppercase tracking-[0.28em] text-muted-foreground">{workOrder.clientName}</p>
            <div>
              <p className="text-2xl font-semibold tracking-tight">{workOrder.address1}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {workOrder.city}, {workOrder.stateCode} {workOrder.postalCode}
              </p>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-6">
            <SummaryCell label="Work Type" value={workOrder.serviceType.replaceAll("_", " ")} />
            <SummaryCell label="Contractor" value={workOrder.contractor?.companyName ?? "Unassigned"} />
            <SummaryCell label="Coordinator" value={workOrder.coordinatorName ?? "Unassigned"} />
            <SummaryCell label="Client Due" value={formatDate(workOrder.clientDueDate)} />
            <SummaryCell label="ETA" value={formatDate(workOrder.etaAt ?? workOrder.contractorDueDate)} />
            <SummaryCell label="Property Ref" value={workOrder.propertyReference ?? "Pending"} />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function QuickAction({
  icon: Icon,
  label,
  enabled,
  onClick
}: {
  icon: typeof Pencil;
  label: string;
  enabled: boolean;
  onClick?: () => void;
}) {
  return (
    <Button size="sm" variant="outline" type="button" disabled={!enabled} onClick={onClick}>
      <Icon className="h-4 w-4" />
      {label}
    </Button>
  );
}

function SummaryPill({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border/60 bg-muted/10 px-3 py-2">
      <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">{label}</p>
      <p className="mt-1 truncate text-sm font-medium">{value}</p>
    </div>
  );
}

function SummaryCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border/70 bg-muted/20 p-3">
      <p className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground">{label}</p>
      <p className="mt-2 text-sm font-medium text-foreground">{value}</p>
    </div>
  );
}

function formatDate(value?: string | null) {
  if (!value) {
    return "N/A";
  }

  return format(new Date(value), "MMM d, yyyy h:mm a");
}
