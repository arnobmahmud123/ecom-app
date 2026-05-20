import { format } from "date-fns";
import { Camera, FolderInput, UploadCloud } from "lucide-react";

import { requirePermission, requireSession } from "@/auth/access";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { listContractorPortalWorkOrdersForView } from "@/server/work-orders";

export default async function ContractorPortalPhotosPage() {
  await requirePermission("portal.photos.manage");
  const session = await requireSession();
  const assignedWorkOrders = await listContractorPortalWorkOrdersForView(session.user);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Mobile Photo Upload"
        description="One-tap contractor upload flow organized by work order, service item, and before/during/after stage."
      />

      <Card className="overflow-hidden">
        <CardHeader className="border-b border-border/60 bg-muted/20">
          <CardTitle>Quick actions</CardTitle>
          <CardDescription>Keep the mobile flow simple: capture, label, upload, and complete the checklist.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2 p-5">
          <Button size="sm" type="button">
            <Camera className="h-4 w-4" />
            Take photo
          </Button>
          <Button size="sm" variant="outline" type="button">
            <UploadCloud className="h-4 w-4" />
            Upload from device
          </Button>
          <Button size="sm" variant="outline" type="button">
            <FolderInput className="h-4 w-4" />
            Upload document
          </Button>
        </CardContent>
      </Card>

      <div className="space-y-4">
        {assignedWorkOrders.length === 0 ? (
          <Card>
            <CardContent className="px-6 py-10 text-center">
              <p className="text-sm font-medium">No assigned work orders for this contractor.</p>
              <p className="mt-2 text-sm text-muted-foreground">
                New assignments will appear here with the required before, during, and after photo sets.
              </p>
            </CardContent>
          </Card>
        ) : (
          assignedWorkOrders.map((workOrder) => (
            <Card key={workOrder.id}>
              <CardHeader>
                <div className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge value={workOrder.priority} />
                    <StatusBadge value={workOrder.status} />
                    <Badge variant="info">{workOrder.orderNumber}</Badge>
                  </div>
                  <div>
                    <CardTitle>{workOrder.address1}</CardTitle>
                    <CardDescription>
                      {workOrder.city}, {workOrder.stateCode} {workOrder.postalCode}
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {workOrder.services.map((service) => {
                  const servicePhotos = workOrder.photos.filter((photo) => photo.serviceId === service.id);
                  const missingCount = service.requiredPhotoChecklist.reduce((total, requirement) => {
                    const count = servicePhotos.filter(
                      (photo) => photo.stage === requirement.stage && photo.label === requirement.label
                    ).length;

                    return total + Math.max(requirement.minCount - count, 0);
                  }, 0);

                  return (
                    <div key={service.id} className="rounded-3xl border border-border/70 bg-white/80 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="font-medium">{service.serviceName}</p>
                          <p className="mt-1 text-sm text-muted-foreground">{service.instructions}</p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <StatusBadge value={service.status} />
                          <Badge variant={missingCount === 0 ? "success" : "warning"}>
                            {missingCount === 0 ? "Ready" : `${missingCount} missing`}
                          </Badge>
                        </div>
                      </div>

                      <div className="mt-4 grid gap-3 md:grid-cols-3">
                        {(["BEFORE", "DURING", "AFTER"] as const).map((stage) => {
                          const stagePhotos = servicePhotos.filter((photo) => photo.stage === stage);
                          const stageRequired = service.requiredPhotoChecklist.filter((item) => item.stage === stage);
                          const stageRequiredCount = stageRequired.reduce((total, item) => total + item.minCount, 0);

                          return (
                            <div key={`${service.id}-${stage}`} className="rounded-2xl border border-border/60 bg-muted/10 p-4">
                              <div className="flex items-center justify-between gap-3">
                                <p className="text-sm font-medium">{stage}</p>
                                <Badge variant={stagePhotos.length >= stageRequiredCount ? "success" : "warning"}>
                                  {stagePhotos.length}/{stageRequiredCount}
                                </Badge>
                              </div>
                              <div className="mt-3 space-y-2">
                                {stageRequired.map((requirement) => (
                                  <p key={requirement.id} className="text-sm text-muted-foreground">
                                    {requirement.label}
                                  </p>
                                ))}
                              </div>
                              <div className="mt-4 space-y-2">
                                {stagePhotos.length === 0 ? (
                                  <div className="rounded-xl border border-dashed border-border/60 px-3 py-4 text-center text-sm text-muted-foreground">
                                    Capture {stage.toLowerCase()} set
                                  </div>
                                ) : (
                                  stagePhotos.map((photo) => (
                                    <div key={photo.id} className="rounded-xl border border-border/60 bg-white p-3">
                                      <div className="flex items-center justify-between gap-2">
                                        <p className="text-sm font-medium">{photo.label ?? photo.fileName}</p>
                                        <Badge variant={photo.isLabeled ? "success" : "warning"}>
                                          {photo.isLabeled ? "Labeled" : "Needs label"}
                                        </Badge>
                                      </div>
                                      <p className="mt-1 text-xs uppercase tracking-[0.14em] text-muted-foreground">
                                        {format(new Date(photo.createdAt), "MMM d, h:mm a")}
                                      </p>
                                    </div>
                                  ))
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
