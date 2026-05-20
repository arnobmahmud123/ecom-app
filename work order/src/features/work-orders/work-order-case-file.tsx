"use client";

import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { format } from "date-fns";

import { AssignmentForm } from "@/features/assignments/assignment-form";
import { WorkOrderClientSyncPanel } from "@/features/work-orders/work-order-client-sync-panel";
import { WorkOrderCaseHeader } from "@/features/work-orders/work-order-case-header";
import { WorkOrderServicesBoard } from "@/features/work-orders/work-order-services-board";
import { WorkOrderPhotoManager } from "@/features/work-orders/work-order-photo-manager";
import { WorkOrderMessageThread } from "@/features/work-orders/work-order-message-thread";
import { WorkOrderPropertyHistory } from "@/features/work-orders/work-order-property-history";
import { WorkOrderActivityFeed } from "@/features/work-orders/work-order-activity-feed";
import { WorkOrderTaskPanel } from "@/features/work-orders/work-order-task-panel";
import { StatusTransitionForm } from "@/features/work-orders/status-transition-form";
import { WorkOrderAttachmentForm } from "@/features/work-orders/work-order-attachment-form";
import { WorkOrderNoteForm } from "@/features/work-orders/work-order-note-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/shared/status-badge";
import { StatusTimeline } from "@/components/shared/status-timeline";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatCurrency, formatPercent } from "@/lib/utils";
import type { WorkOrderFinanceSummary } from "@/server/accounting";
import type { AssignmentCandidate } from "@/server/contractors";
import type { WorkOrderDetail, WorkOrderTaskAssigneeOption } from "@/server/work-orders";

type CaseTab =
  | "overview"
  | "instructions"
  | "office-results"
  | "services"
  | "field-results"
  | "photos-documents"
  | "qc-review"
  | "bids-invoice"
  | "messages"
  | "property-info"
  | "client-sync"
  | "activity-history";

type WorkOrderCaseFileProps = {
  workOrder: WorkOrderDetail;
  assignmentCandidates: AssignmentCandidate[];
  taskAssignees: WorkOrderTaskAssigneeOption[];
  finance: WorkOrderFinanceSummary | null;
  canManageNotes: boolean;
  canManageAttachments: boolean;
  canManagePhotos: boolean;
  canAssign: boolean;
  canEdit: boolean;
  canManageBids: boolean;
  canReviewQc: boolean;
  canViewFinance: boolean;
  canManageAccounting: boolean;
  canManageTasks: boolean;
  canViewPropertyHistory: boolean;
  canViewClientSync: boolean;
};

export function WorkOrderCaseFile({
  workOrder,
  assignmentCandidates,
  taskAssignees,
  finance,
  canManageNotes,
  canManageAttachments,
  canManagePhotos,
  canAssign,
  canEdit,
  canManageBids,
  canReviewQc,
  canViewFinance,
  canManageAccounting,
  canManageTasks,
  canViewPropertyHistory,
  canViewClientSync
}: WorkOrderCaseFileProps) {
  const [activeTab, setActiveTab] = useState<CaseTab>("overview");
  const [pendingAnchor, setPendingAnchor] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [taskComposerOpen, setTaskComposerOpen] = useState(false);

  useEffect(() => {
    if (!pendingAnchor) {
      return;
    }

    const timeout = window.setTimeout(() => {
      const element = document.getElementById(pendingAnchor);
      element?.scrollIntoView({ behavior: "smooth", block: "start" });
      setPendingAnchor(null);
    }, 90);

    return () => window.clearTimeout(timeout);
  }, [activeTab, pendingAnchor]);

  function focusSection(tab: CaseTab, anchor?: string, message?: string) {
    setActiveTab(tab);
    if (anchor) {
      setPendingAnchor(anchor);
    }
    if (message) {
      setActionMessage(message);
    }
  }

  async function copyCaseSummary() {
    const summary = [
      `Work order: ${workOrder.orderNumber}`,
      `Client: ${workOrder.clientName}`,
      `Address: ${workOrder.address1}, ${workOrder.city}, ${workOrder.stateCode} ${workOrder.postalCode}`,
      `Status: ${workOrder.status}`,
      `Contractor: ${workOrder.contractor?.companyName ?? "Unassigned"}`
    ].join("\n");

    try {
      await navigator.clipboard.writeText(summary);
      setActionMessage("Copied case summary to the clipboard.");
    } catch {
      setActionMessage("Clipboard access is unavailable in this browser.");
    }
  }

  function openPrintPreview() {
    window.print();
    setActionMessage("Opened the browser print flow for this case file.");
  }

  return (
    <div className="space-y-6">
      <WorkOrderCaseHeader
        workOrder={workOrder}
        canEdit={canEdit}
        canAssign={canAssign}
        canManageBids={canManageBids}
        canManageAccounting={canManageAccounting}
        canManageTasks={canManageTasks}
        canViewPropertyHistory={canViewPropertyHistory}
        onEdit={() =>
          focusSection(
            "instructions",
            "case-instructions",
            "Editing starts inside the case-file tabs. Full metadata edit sheet is still queued."
          )
        }
        onPrint={openPrintPreview}
        onDuplicate={copyCaseSummary}
        onAddTask={() => {
          setTaskComposerOpen(true);
          focusSection("overview", "work-order-tasks", "Task composer opened.");
        }}
        onReassign={() => focusSection("overview", "assignment-section", "Assignment controls ready.")}
        onMessages={() => focusSection("messages", "work-order-note-form")}
        onPropertyHistory={() => focusSection("property-info", "property-history")}
        onCreateBid={() => focusSection("bids-invoice", "bid-workflow")}
        onCreateInvoice={() => focusSection("bids-invoice", "invoice-state")}
        onArchiveCancel={() =>
          focusSection(
            "overview",
            "status-machine",
            "Use the status machine to put the order on hold or cancel it with a reason."
          )
        }
      />

      {actionMessage ? (
        <div className="rounded-2xl border border-sky-200 bg-sky-50/70 px-4 py-3 text-sm text-sky-700">
          {actionMessage}
        </div>
      ) : null}

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
        <CountCard label="Services" value={workOrder.moduleCounts.services} tone="default" />
        <CountCard label="Photos" value={workOrder.moduleCounts.photos} tone="info" />
        <CountCard label="Docs" value={workOrder.moduleCounts.documents} tone="default" />
        <CountCard label="Messages" value={workOrder.moduleCounts.notes} tone="warning" />
        <CountCard label="Sync Events" value={workOrder.moduleCounts.syncLogs} tone="info" />
      </div>

      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as CaseTab)} className="space-y-4">
        <TabsList className="h-auto w-full flex-wrap justify-start gap-2 rounded-2xl p-2">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="instructions">Instructions</TabsTrigger>
          <TabsTrigger value="office-results">Office Results</TabsTrigger>
          <TabsTrigger value="services">Services</TabsTrigger>
          <TabsTrigger value="field-results">Field Results</TabsTrigger>
          <TabsTrigger value="photos-documents">Photos & Documents</TabsTrigger>
          <TabsTrigger value="qc-review">QC Review</TabsTrigger>
          <TabsTrigger value="bids-invoice">Bids & Invoice</TabsTrigger>
          <TabsTrigger value="messages">Messages</TabsTrigger>
          {canViewPropertyHistory ? <TabsTrigger value="property-info">Property Info</TabsTrigger> : null}
          {canViewClientSync ? <TabsTrigger value="client-sync">Client Sync</TabsTrigger> : null}
          <TabsTrigger value="activity-history">Activity History</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Case snapshot</CardTitle>
                  <CardDescription>Operational status, routing context, and service-line completion at a glance.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-3 md:grid-cols-2">
                    <InfoRow label="Client" value={workOrder.client?.name ?? workOrder.clientName} />
                    <InfoRow label="Work type" value={workOrder.serviceType.replaceAll("_", " ")} />
                    <InfoRow label="Contractor" value={workOrder.contractor?.companyName ?? "Unassigned"} />
                    <InfoRow label="Coordinator" value={workOrder.coordinatorName ?? "Unassigned"} />
                    <InfoRow label="Client due" value={formatDate(workOrder.clientDueDate)} />
                    <InfoRow label="ETA" value={formatDate(workOrder.etaAt ?? workOrder.contractorDueDate)} />
                  </div>
                  <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                    {workOrder.services.map((service) => (
                      <ServiceProgressCard key={service.id} service={service} photos={workOrder.photos} />
                    ))}
                  </div>
                </CardContent>
              </Card>

              <StatusTimeline events={workOrder.timeline} />

              <WorkOrderTaskPanel
                workOrderId={workOrder.id}
                tasks={workOrder.tasks}
                canManageTasks={canManageTasks}
                assignees={taskAssignees}
                composerOpen={taskComposerOpen}
                onComposerOpenChange={setTaskComposerOpen}
              />

              <WorkOrderActivityFeed items={workOrder.activityFeed.slice(0, 8)} />
            </div>

            <div className="space-y-6">
              <div id="status-machine" className="scroll-mt-28">
                <StatusTransitionForm
                  workOrderId={workOrder.id}
                  currentStatus={workOrder.status}
                  transitions={workOrder.availableTransitions}
                />
              </div>

              {canAssign ? (
                <div id="assignment-section" className="scroll-mt-28">
                  <AssignmentForm workOrderId={workOrder.id} candidates={assignmentCandidates} />
                </div>
              ) : null}

              <Card>
                <CardHeader>
                  <CardTitle>Assignment history</CardTitle>
                  <CardDescription>Dispatch and reassignment trail for the current order.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {workOrder.assignmentHistory.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No assignment history recorded yet.</p>
                  ) : (
                    workOrder.assignmentHistory.map((assignment) => (
                      <div key={assignment.id} className="rounded-2xl border border-border/70 bg-white/80 p-4">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="font-medium">{assignment.contractorName}</p>
                            <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
                              Sequence {assignment.sequence} • Assigned by {assignment.assignedByName}
                            </p>
                          </div>
                          <StatusBadge value={assignment.status} />
                        </div>
                        <div className="mt-3 grid gap-2 text-sm text-muted-foreground">
                          <p>Assigned: {formatDate(assignment.assignedAt)}</p>
                          <p>Accepted: {formatDate(assignment.acceptedAt)}</p>
                          <p>Due: {formatDate(assignment.dueAt)}</p>
                          <p>Message: {assignment.message ?? "N/A"}</p>
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="instructions" className="space-y-6">
          <div id="case-instructions" className="scroll-mt-28">
            <Card>
              <CardHeader>
                <CardTitle>Global instructions</CardTitle>
                <CardDescription>Client-level and processor-level instructions that apply to the whole work order.</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-7 text-muted-foreground">
                  {workOrder.instructions ?? "No work-order instructions provided."}
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 xl:grid-cols-2">
            {workOrder.services.map((service) => (
              <Card key={service.id}>
                <CardHeader>
                  <div className="flex items-center justify-between gap-3">
                    <CardTitle>{service.serviceName}</CardTitle>
                    <StatusBadge value={service.status} />
                  </div>
                  <CardDescription>{service.serviceType.replaceAll("_", " ")}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-sm text-muted-foreground">{service.instructions ?? "No service-specific instructions."}</p>
                  <p className="text-sm text-muted-foreground">{service.notes ?? "No service notes."}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="office-results" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Office results</CardTitle>
              <CardDescription>
                Processor and coordinator review fields stay separate from field execution so readiness is clear before QC and client sync.
              </CardDescription>
            </CardHeader>
          </Card>
          <WorkOrderServicesBoard services={workOrder.services} photos={workOrder.photos} mode="office-results" />
        </TabsContent>

        <TabsContent value="services">
          <WorkOrderServicesBoard services={workOrder.services} photos={workOrder.photos} mode="services" />
        </TabsContent>

        <TabsContent value="field-results">
          <WorkOrderServicesBoard services={workOrder.services} photos={workOrder.photos} mode="field-results" />
        </TabsContent>

        <TabsContent value="photos-documents" className="space-y-6">
          <WorkOrderPhotoManager
            workOrderId={workOrder.id}
            orderNumber={workOrder.orderNumber}
            services={workOrder.services}
            photos={workOrder.photos}
            documents={workOrder.documents}
            canManagePhotos={canManagePhotos}
            canManageDocuments={canManageAttachments}
          />

          {canManageAttachments ? (
            <Card>
              <CardHeader>
                <CardTitle>General attachment intake</CardTitle>
                <CardDescription>Operational upload entry point for ad hoc files and support artifacts.</CardDescription>
              </CardHeader>
              <CardContent>
                <WorkOrderAttachmentForm workOrderId={workOrder.id} />
              </CardContent>
            </Card>
          ) : null}
        </TabsContent>

        <TabsContent value="qc-review" className="space-y-6">
          <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
            <Card>
              <CardHeader>
                <CardTitle>QC queue state</CardTitle>
                <CardDescription>Review scores, checklist notes, and revision blockers.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {workOrder.qcReviews.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No QC reviews logged yet.</p>
                ) : (
                  workOrder.qcReviews.map((review) => (
                    <div key={review.id} className="rounded-2xl border border-border/70 bg-white/80 p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="font-medium">{review.reviewerName}</p>
                          <p className="mt-1 text-sm text-muted-foreground">{review.summary ?? "No summary provided."}</p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <StatusBadge value={review.status} />
                          {review.score !== null ? <Badge variant="info">Score {review.score}</Badge> : null}
                        </div>
                      </div>
                      <pre className="mt-4 whitespace-pre-wrap break-words rounded-2xl bg-muted/20 p-3 text-sm text-muted-foreground">
                        {review.checklist ? JSON.stringify(review.checklist, null, 2) : "No checklist data recorded."}
                      </pre>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>QC readiness</CardTitle>
                <CardDescription>Module health before processor or client-facing final submission.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <InfoRow label="Photos uploaded" value={`${workOrder.moduleCounts.photos}`} />
                <InfoRow label="Documents attached" value={`${workOrder.moduleCounts.documents}`} />
                <InfoRow label="Messages" value={`${workOrder.moduleCounts.notes}`} />
                <InfoRow label="Sync attempts" value={`${workOrder.moduleCounts.syncLogs}`} />
                <div className="rounded-2xl border border-border/70 bg-muted/15 p-4">
                  <p className="text-sm font-medium">Reviewer permissions</p>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {canReviewQc
                      ? "QC review actions are enabled for this user."
                      : "This user can view QC detail but cannot submit QC decisions."}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="bids-invoice" className="space-y-6">
          <div className="grid gap-6 xl:grid-cols-2">
            <div id="bid-workflow" className="scroll-mt-28">
              <Card>
                <CardHeader>
                  <CardTitle>Bid workflow</CardTitle>
                  <CardDescription>Initial bids, rebids, internal review, and client submission state.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {workOrder.bids.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No bids recorded for this order.</p>
                  ) : (
                    workOrder.bids.map((bid) => (
                      <div key={bid.id} className="rounded-2xl border border-border/70 bg-white/80 p-4">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="font-medium">
                              {bid.type.replaceAll("_", " ")} • {formatCurrency(bid.amountCents / 100)}
                            </p>
                            <p className="mt-1 text-sm text-muted-foreground">{bid.reason ?? "No bid reason provided."}</p>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <StatusBadge value={bid.status} />
                            <StatusBadge value={bid.internalReviewStatus} />
                            <StatusBadge value={bid.clientSubmissionStatus} />
                          </div>
                        </div>
                        <div className="mt-4 grid gap-2 text-sm text-muted-foreground">
                          {bid.lineItems.map((item) => (
                            <p key={item.id}>
                              {item.lineCode}: {item.description} ({item.quantity} x {formatCurrency(item.unitPriceCents / 100)}) ={" "}
                              {formatCurrency(item.totalPriceCents / 100)}
                            </p>
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>

            <div className="space-y-6">
              <div id="invoice-state" className="scroll-mt-28">
                <Card>
                  <CardHeader>
                    <CardTitle>Invoice state</CardTitle>
                    <CardDescription>Invoice packet readiness and client billables linked to this order.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {workOrder.invoices.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No invoice record has been created yet.</p>
                    ) : (
                      workOrder.invoices.map((invoice) => (
                        <div key={invoice.id} className="rounded-2xl border border-border/70 bg-white/80 p-4">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <p className="font-medium">{invoice.invoiceNumber ?? "Draft invoice"}</p>
                              <p className="mt-1 text-sm text-muted-foreground">{invoice.notes ?? "No invoice notes."}</p>
                            </div>
                            <StatusBadge value={invoice.status} />
                          </div>
                          <div className="mt-4 grid gap-2 text-sm text-muted-foreground">
                            <p>Subtotal: {formatCurrency(invoice.subtotalCents / 100)}</p>
                            <p>Fees: {formatCurrency(invoice.feesCents / 100)}</p>
                            <p>Deductions: {formatCurrency(invoice.deductionAmountCents / 100)}</p>
                            <p>Total: {formatCurrency(invoice.totalCents / 100)}</p>
                          </div>
                        </div>
                      ))
                    )}
                  </CardContent>
                </Card>
              </div>

              {canViewFinance ? (
                <Card>
                  <CardHeader>
                    <CardTitle>Profitability snapshot</CardTitle>
                    <CardDescription>Receivable, payable, and margin by work order.</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {finance ? (
                      <div className="grid gap-3 md:grid-cols-4">
                        <CountCard label="Billable" value={formatCurrency(finance.profitability.billableCents / 100)} tone="info" />
                        <CountCard label="Payable" value={formatCurrency(finance.profitability.payableCents / 100)} tone="default" />
                        <CountCard label="Profit" value={formatCurrency(finance.profitability.profitCents / 100)} tone="success" />
                        <CountCard
                          label="Margin"
                          value={
                            finance.profitability.marginPercent === null
                              ? "N/A"
                              : formatPercent(finance.profitability.marginPercent)
                          }
                          tone="warning"
                        />
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">No finance summary available for this work order.</p>
                    )}
                  </CardContent>
                </Card>
              ) : null}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="messages" className="space-y-6">
          {canManageNotes ? (
            <div id="work-order-note-form" className="scroll-mt-28">
              <WorkOrderNoteForm workOrderId={workOrder.id} />
            </div>
          ) : null}
          <WorkOrderMessageThread notes={workOrder.notes} />
        </TabsContent>

        {canViewPropertyHistory ? (
          <TabsContent value="property-info">
            <div id="property-history" className="scroll-mt-28">
              <WorkOrderPropertyHistory propertyProfile={workOrder.propertyProfile} propertyHistory={workOrder.propertyHistory} />
            </div>
          </TabsContent>
        ) : null}

        {canViewClientSync ? (
          <TabsContent value="client-sync">
            <WorkOrderClientSyncPanel syncLogs={workOrder.syncLogs} canResubmit={canEdit} />
          </TabsContent>
        ) : null}

        <TabsContent value="activity-history" className="space-y-6">
          <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
            <StatusTimeline events={workOrder.timeline} />
            <WorkOrderActivityFeed items={workOrder.activityFeed} />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function ServiceProgressCard({
  service,
  photos
}: {
  service: WorkOrderDetail["services"][number];
  photos: WorkOrderDetail["photos"];
}) {
  const servicePhotos = photos.filter((photo) => photo.serviceId === service.id);
  const missingPhotoCount = service.requiredPhotoChecklist.reduce((total, requirement) => {
    const count = servicePhotos.filter(
      (photo) => photo.stage === requirement.stage && photo.label === requirement.label
    ).length;

    return total + Math.max(requirement.minCount - count, 0);
  }, 0);

  const officeReady = isResultSetReady(service.officeResults);
  const fieldReady = isResultSetReady(service.fieldResults);
  const billingReady =
    service.completionState === "COMPLETE" &&
    service.clientAmountCents !== null &&
    service.contractorAmountCents !== null;
  const qcBlocked = service.status === "QC_FLAGGED" || service.completionState === "NEEDS_REVISION";

  return (
    <div className="rounded-2xl border border-border/70 bg-white/80 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium">{service.serviceName}</p>
          <p className="mt-1 text-sm text-muted-foreground">{service.status.replaceAll("_", " ")}</p>
        </div>
        <StatusBadge value={service.completionState} />
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Badge variant={officeReady ? "success" : "warning"}>Office</Badge>
        <Badge variant={fieldReady ? "success" : "warning"}>Field</Badge>
        <Badge variant={missingPhotoCount === 0 ? "success" : "warning"}>Photos</Badge>
        <Badge variant={qcBlocked ? "danger" : "success"}>{qcBlocked ? "QC blocked" : "QC clear"}</Badge>
        <Badge variant={billingReady ? "success" : "warning"}>Billing</Badge>
      </div>
    </div>
  );
}

function isResultSetReady(
  results: WorkOrderDetail["services"][number]["officeResults"] | WorkOrderDetail["services"][number]["fieldResults"]
) {
  if (results.length === 0) {
    return false;
  }

  return results.every((result) => {
    const normalized = result.value.trim().toLowerCase();

    return ![
      "pending",
      "not started",
      "awaiting",
      "not authorized yet",
      "not collected",
      "unknown"
    ].some((token) => normalized.includes(token));
  });
}

function InfoRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="rounded-2xl border border-border/70 bg-white/80 p-4">
      <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">{label}</p>
      <div className="mt-2 text-sm font-medium">{value}</div>
    </div>
  );
}

function CountCard({
  label,
  value,
  tone
}: {
  label: string;
  value: ReactNode;
  tone: "default" | "info" | "warning" | "success";
}) {
  const toneClassName =
    tone === "success"
      ? "border-emerald-200 bg-emerald-50/70"
      : tone === "warning"
        ? "border-amber-200 bg-amber-50/70"
        : tone === "info"
          ? "border-sky-200 bg-sky-50/70"
          : "border-border/70 bg-white/80";

  return (
    <div className={`rounded-2xl border p-4 ${toneClassName}`}>
      <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">{label}</p>
      <p className="mt-2 text-2xl font-semibold">{value}</p>
    </div>
  );
}

function formatDate(value?: string | null) {
  if (!value) {
    return "N/A";
  }

  return format(new Date(value), "MMM d, yyyy h:mm a");
}
