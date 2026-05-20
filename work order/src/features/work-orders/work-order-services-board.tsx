import type { ReactNode } from "react";
import { format } from "date-fns";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import type { WorkOrderDetailPhoto, WorkOrderDetailService } from "@/server/work-orders";
import { formatCurrency } from "@/lib/utils";

type WorkOrderServicesBoardProps = {
  services: WorkOrderDetailService[];
  photos: WorkOrderDetailPhoto[];
  mode?: "services" | "office-results" | "field-results";
};

export function WorkOrderServicesBoard({
  services,
  photos,
  mode = "services"
}: WorkOrderServicesBoardProps) {
  return (
    <div className="space-y-4">
      {services.map((service) => {
        const servicePhotos = photos.filter((photo) => photo.serviceId === service.id);
        const missingPhotoCount = service.requiredPhotoChecklist.reduce((total, requirement) => {
          const requirementCount = servicePhotos.filter(
            (photo) => photo.stage === requirement.stage && photo.label === requirement.label
          ).length;

          return total + Math.max(requirement.minCount - requirementCount, 0);
        }, 0);
        const readiness = getServiceReadiness(service, missingPhotoCount);
        const visibleResults =
          mode === "field-results"
            ? service.fieldResults
            : mode === "office-results"
              ? service.officeResults
              : service.officeResults;

        return (
          <Card key={service.id} className="overflow-hidden">
            <CardHeader className="border-b border-border/60 bg-muted/20">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge value={service.status} />
                    <StatusBadge value={service.completionState} />
                    {missingPhotoCount > 0 ? <Badge variant="warning">{missingPhotoCount} photo gap(s)</Badge> : null}
                  </div>
                  <CardTitle>{service.serviceName}</CardTitle>
                  <CardDescription>{service.instructions ?? "No service-specific instructions."}</CardDescription>
                </div>

                <div className="grid gap-2 sm:grid-cols-3">
                  <MetricChip label="Bid" value={formatCurrency((service.bidAmountCents ?? 0) / 100)} />
                  <MetricChip label="Client" value={formatCurrency((service.clientAmountCents ?? 0) / 100)} />
                  <MetricChip label="Contractor" value={formatCurrency((service.contractorAmountCents ?? 0) / 100)} />
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-5 p-5">
              <div className="flex flex-wrap gap-2">
                <ReadinessBadge label="Office ready" ready={readiness.officeReady} />
                <ReadinessBadge label="Field ready" ready={readiness.fieldReady} />
                <ReadinessBadge label="Photo complete" ready={readiness.photoComplete} />
                <ReadinessBadge label="QC clear" ready={!readiness.qcBlocked} />
                <ReadinessBadge label="Billing ready" ready={readiness.billingReady} />
              </div>

              <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
                <div className="space-y-4">
                  <div className="grid gap-3 md:grid-cols-2">
                    <DetailCard label="Measurements">
                      {service.measurements.length === 0 ? (
                        <p className="text-sm text-muted-foreground">No measurements recorded.</p>
                      ) : (
                        service.measurements.map((measurement) => (
                          <p key={`${service.id}-${measurement.label}`} className="text-sm text-muted-foreground">
                            <span className="font-medium text-foreground">{measurement.label}:</span>{" "}
                            {measurement.value}
                            {measurement.unit ? ` ${measurement.unit}` : ""}
                          </p>
                        ))
                      )}
                    </DetailCard>

                    <DetailCard label="Required photo set">
                      {service.requiredPhotoChecklist.map((item) => (
                        <p key={item.id} className="text-sm text-muted-foreground">
                          <span className="font-medium text-foreground">{item.stage}:</span> {item.label} x{item.minCount}
                        </p>
                      ))}
                    </DetailCard>
                  </div>

                  <DetailCard label={mode === "services" ? "Service notes" : "Operational notes"}>
                    <p className="text-sm text-muted-foreground">{service.notes ?? "No notes on this line item."}</p>
                  </DetailCard>
                </div>

                <div className="grid gap-3">
                  <DetailCard label={getResultLabel(mode)}>
                    {visibleResults.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No result fields captured yet.</p>
                    ) : (
                      visibleResults.map((result) => (
                        <ResultRow key={`${service.id}-${result.label}`} label={result.label} value={result.value} />
                      ))
                    )}
                  </DetailCard>

                  <DetailCard label="Latest media">
                    {servicePhotos.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No labeled photos uploaded yet.</p>
                    ) : (
                      servicePhotos.slice(0, 3).map((photo) => (
                        <div key={photo.id} className="rounded-xl border border-border/60 bg-white/70 p-3">
                          <div className="flex items-center justify-between gap-3">
                            <p className="text-sm font-medium">{photo.label ?? photo.fileName}</p>
                            <StatusBadge value={photo.stage ?? "UNSTAGED"} />
                          </div>
                          <p className="mt-1 text-xs uppercase tracking-[0.16em] text-muted-foreground">
                            {format(new Date(photo.createdAt), "MMM d, yyyy h:mm a")}
                          </p>
                        </div>
                      ))
                    )}
                  </DetailCard>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

function MetricChip({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border/70 bg-white/70 p-3">
      <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">{label}</p>
      <p className="mt-2 text-sm font-semibold">{value}</p>
    </div>
  );
}

function DetailCard({
  label,
  children
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-border/70 bg-white/80 p-4">
      <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">{label}</p>
      <div className="mt-3 space-y-2">{children}</div>
    </div>
  );
}

function ResultRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-border/50 pb-2 last:border-b-0 last:pb-0">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="text-right text-sm font-medium">{value}</p>
    </div>
  );
}

function ReadinessBadge({ label, ready }: { label: string; ready: boolean }) {
  return <Badge variant={ready ? "success" : "warning"}>{label}</Badge>;
}

function getResultLabel(mode: WorkOrderServicesBoardProps["mode"]) {
  if (mode === "field-results") {
    return "Field Results";
  }

  if (mode === "office-results") {
    return "Office Results";
  }

  return "Office Results";
}

function getServiceReadiness(service: WorkOrderDetailService, missingPhotoCount: number) {
  const officeReady = isResultsReady(service.officeResults);
  const fieldReady = isResultsReady(service.fieldResults);
  const photoComplete = missingPhotoCount === 0 && service.requiredPhotoChecklist.length > 0;
  const qcBlocked = service.status === "QC_FLAGGED" || service.completionState === "NEEDS_REVISION";
  const billingReady =
    service.completionState === "COMPLETE" &&
    service.clientAmountCents !== null &&
    service.contractorAmountCents !== null;

  return {
    officeReady,
    fieldReady,
    photoComplete,
    qcBlocked,
    billingReady
  };
}

function isResultsReady(
  results: WorkOrderDetailService["officeResults"] | WorkOrderDetailService["fieldResults"]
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
