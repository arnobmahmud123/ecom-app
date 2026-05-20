"use client";

import type { ReactNode } from "react";
import { useMemo, useRef, useState } from "react";
import { format } from "date-fns";
import {
  Download,
  FileDown,
  FolderInput,
  ImagePlus,
  Move,
  ScanLine,
  Tag,
  Trash2,
  Unplug,
  UploadCloud
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StatusBadge } from "@/components/shared/status-badge";
import type {
  WorkOrderDetailDocument,
  WorkOrderDetailPhoto,
  WorkOrderDetailService
} from "@/server/work-orders";

type WorkOrderPhotoManagerProps = {
  workOrderId: string;
  orderNumber: string;
  services: WorkOrderDetailService[];
  photos: WorkOrderDetailPhoto[];
  documents: WorkOrderDetailDocument[];
  canManagePhotos: boolean;
  canManageDocuments: boolean;
};

type ManagedPhoto = WorkOrderDetailPhoto & {
  lastAction: string | null;
};

type ManagedDocument = WorkOrderDetailDocument & {
  lastAction: string | null;
};

const stages = ["BEFORE", "DURING", "AFTER"] as const;

export function WorkOrderPhotoManager({
  workOrderId,
  orderNumber,
  services,
  photos,
  documents,
  canManagePhotos,
  canManageDocuments
}: WorkOrderPhotoManagerProps) {
  const [photoState, setPhotoState] = useState<ManagedPhoto[]>(
    photos.map((photo) => ({
      ...photo,
      lastAction: null
    }))
  );
  const [documentState, setDocumentState] = useState<ManagedDocument[]>(
    documents.map((document) => ({
      ...document,
      lastAction: null
    }))
  );
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkLabel, setBulkLabel] = useState("");
  const [targetServiceId, setTargetServiceId] = useState(services[0]?.id ?? "");
  const [targetStage, setTargetStage] = useState<(typeof stages)[number]>("AFTER");
  const [uploadServiceId, setUploadServiceId] = useState(services[0]?.id ?? "");
  const [uploadStage, setUploadStage] = useState<(typeof stages)[number]>("BEFORE");
  const [uploadLabel, setUploadLabel] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const documentInputRef = useRef<HTMLInputElement | null>(null);

  const selectedPhotoIds = selectedIds
    .filter((id) => id.startsWith("photo:"))
    .map((id) => id.replace("photo:", ""));
  const selectedDocumentIds = selectedIds
    .filter((id) => id.startsWith("document:"))
    .map((id) => id.replace("document:", ""));

  const selectedCount = selectedIds.length;
  const totalMissingPhotos = useMemo(
    () =>
      services.reduce((total, service) => {
        const servicePhotos = photoState.filter((photo) => photo.serviceId === service.id);
        return (
          total +
          service.requiredPhotoChecklist.reduce((serviceTotal, requirement) => {
            const count = servicePhotos.filter(
              (photo) => photo.stage === requirement.stage && photo.label === requirement.label
            ).length;
            return serviceTotal + Math.max(requirement.minCount - count, 0);
          }, 0)
        );
      }, 0),
    [photoState, services]
  );

  function toggleSelection(id: string) {
    setSelectedIds((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  function clearSelection() {
    setSelectedIds([]);
  }

  function registerFiles(files: FileList | null, kind: "photo" | "document") {
    if (!files || files.length === 0) {
      return;
    }

    const now = new Date().toISOString();

    if (kind === "photo") {
      const nextPhotos = Array.from(files).map((file, index) => ({
        id: `local_photo_${Date.now()}_${index}`,
        serviceId: uploadServiceId || null,
        category: "OTHER",
        stage: uploadStage,
        label: uploadLabel.trim() || null,
        isLabeled: uploadLabel.trim().length > 0,
        fileName: file.name,
        fileKey: `local/${workOrderId}/photos/${file.name}`,
        caption: uploadLabel.trim() || null,
        takenAt: now,
        metadata: {
          localUpload: true,
          size: file.size,
          type: file.type
        },
        createdAt: now,
        uploaderName: "Current user",
        lastAction: "Uploaded locally from device"
      }));

      setPhotoState((current) => [...nextPhotos, ...current]);
      setMessage(`Registered ${nextPhotos.length} photo(s) for ${getServiceName(services, uploadServiceId)}.`);
    } else {
      const nextDocuments = Array.from(files).map((file, index) => ({
        id: `local_document_${Date.now()}_${index}`,
        serviceId: uploadServiceId || null,
        category: "DOCUMENT",
        visibility: "INTERNAL",
        label: uploadLabel.trim() || file.name,
        fileName: file.name,
        fileKey: `local/${workOrderId}/documents/${file.name}`,
        fileType: file.type || null,
        fileSize: file.size,
        createdAt: now,
        uploaderName: "Current user",
        lastAction: "Registered as case-file document"
      }));

      setDocumentState((current) => [...nextDocuments, ...current]);
      setMessage(`Registered ${nextDocuments.length} document(s) for review.`);
    }

    clearSelection();
    setUploadLabel("");
  }

  function applyLabel() {
    const label = bulkLabel.trim();

    if (!label || selectedPhotoIds.length === 0) {
      setMessage("Select at least one photo and enter a label.");
      return;
    }

    setPhotoState((current) =>
      current.map((photo) =>
        selectedPhotoIds.includes(photo.id)
          ? {
              ...photo,
              label,
              caption: photo.caption ?? label,
              isLabeled: true,
              lastAction: `Labeled as ${label}`
            }
          : photo
      )
    );
    setMessage(`Applied "${label}" to ${selectedPhotoIds.length} photo(s).`);
  }

  function removeLabel() {
    if (selectedPhotoIds.length === 0) {
      setMessage("Select at least one photo to unlabel.");
      return;
    }

    setPhotoState((current) =>
      current.map((photo) =>
        selectedPhotoIds.includes(photo.id)
          ? {
              ...photo,
              label: null,
              isLabeled: false,
              lastAction: "Label removed"
            }
          : photo
      )
    );
    setMessage(`Removed labels from ${selectedPhotoIds.length} photo(s).`);
  }

  function moveSelected() {
    if (selectedPhotoIds.length === 0) {
      setMessage("Select at least one photo to move.");
      return;
    }

    const serviceName = getServiceName(services, targetServiceId);

    setPhotoState((current) =>
      current.map((photo) =>
        selectedPhotoIds.includes(photo.id)
          ? {
              ...photo,
              serviceId: targetServiceId || null,
              stage: targetStage,
              lastAction: `Moved to ${serviceName} / ${targetStage}`
            }
          : photo
      )
    );
    setMessage(`Moved ${selectedPhotoIds.length} photo(s) to ${serviceName} / ${targetStage}.`);
  }

  function deleteSelected() {
    if (selectedIds.length === 0) {
      setMessage("Select photos or documents to remove.");
      return;
    }

    setPhotoState((current) => current.filter((photo) => !selectedPhotoIds.includes(photo.id)));
    setDocumentState((current) => current.filter((document) => !selectedDocumentIds.includes(document.id)));
    setMessage(`Deleted ${selectedIds.length} selected item(s) from the local review state.`);
    clearSelection();
  }

  function downloadManifest(scope: "selected" | "all") {
    const manifestPhotos = scope === "selected"
      ? photoState.filter((photo) => selectedPhotoIds.includes(photo.id))
      : photoState;
    const manifestDocuments = scope === "selected"
      ? documentState.filter((document) => selectedDocumentIds.includes(document.id))
      : documentState;

    if (scope === "selected" && manifestPhotos.length + manifestDocuments.length === 0) {
      setMessage("Select files before downloading a subset manifest.");
      return;
    }

    const manifest = [
      `Work order: ${orderNumber}`,
      `Scope: ${scope}`,
      "",
      "Photos",
      ...manifestPhotos.map(
        (photo) =>
          `- ${photo.fileName} | ${getServiceName(services, photo.serviceId)} | ${photo.stage ?? "UNSTAGED"} | ${photo.label ?? "UNLABELED"}`
      ),
      "",
      "Documents",
      ...manifestDocuments.map(
        (document) => `- ${document.fileName} | ${getServiceName(services, document.serviceId)} | ${document.visibility}`
      )
    ].join("\n");

    downloadTextFile(`${orderNumber.toLowerCase()}-${scope}-manifest.txt`, manifest);
    setMessage(`Downloaded ${scope} manifest.`);
  }

  function openPacketPreview() {
    const packetWindow = window.open("", "_blank", "noopener,noreferrer");

    if (!packetWindow) {
      setMessage("Allow popups to open the packet preview.");
      return;
    }

    const serviceSections = services
      .map((service) => {
        const servicePhotos = photoState.filter((photo) => photo.serviceId === service.id);
        const serviceDocuments = documentState.filter((document) => document.serviceId === service.id);

        return `
          <section style="margin-bottom: 32px;">
            <h2 style="margin: 0 0 12px;">${escapeHtml(service.serviceName)}</h2>
            <p style="margin: 0 0 16px; color: #52606d;">${escapeHtml(service.instructions ?? "No service instructions.")}</p>
            <h3>Photos</h3>
            <ul>
              ${servicePhotos
                .map(
                  (photo) =>
                    `<li>${escapeHtml(photo.fileName)} | ${escapeHtml(photo.stage ?? "UNSTAGED")} | ${escapeHtml(photo.label ?? "UNLABELED")}</li>`
                )
                .join("") || "<li>No photos registered.</li>"}
            </ul>
            <h3>Documents</h3>
            <ul>
              ${serviceDocuments
                .map((document) => `<li>${escapeHtml(document.fileName)} | ${escapeHtml(document.visibility)}</li>`)
                .join("") || "<li>No documents registered.</li>"}
            </ul>
          </section>
        `;
      })
      .join("");

    packetWindow.document.write(`
      <html>
        <head>
          <title>${escapeHtml(orderNumber)} packet preview</title>
        </head>
        <body style="font-family: ui-sans-serif, system-ui, sans-serif; padding: 32px; color: #111827;">
          <h1 style="margin-bottom: 8px;">${escapeHtml(orderNumber)} packet preview</h1>
          <p style="margin: 0 0 24px; color: #52606d;">Media packet scaffold for print-to-PDF review.</p>
          ${serviceSections}
        </body>
      </html>
    `);
    packetWindow.document.close();
    setMessage("Opened packet preview for print-to-PDF export.");
  }

  return (
    <div className="space-y-6">
      <Card className="overflow-hidden">
        <CardHeader className="border-b border-border/60 bg-muted/20">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <CardTitle>Photo and document control</CardTitle>
              <CardDescription>
                Structured media review grouped by service item and stage, with checklist gaps surfaced before final submit.
              </CardDescription>
            </div>

            <div className="flex flex-wrap gap-2">
              <ActionButton icon={ImagePlus} label="Upload photos" enabled={canManagePhotos} onClick={() => photoInputRef.current?.click()} />
              <ActionButton icon={FolderInput} label="Upload docs" enabled={canManageDocuments} onClick={() => documentInputRef.current?.click()} />
              <ActionButton icon={Tag} label="Label" enabled={canManagePhotos} onClick={applyLabel} />
              <ActionButton icon={Unplug} label="Unlabel" enabled={canManagePhotos} onClick={removeLabel} />
              <ActionButton icon={Move} label="Move" enabled={canManagePhotos} onClick={moveSelected} />
              <ActionButton icon={Trash2} label="Delete" enabled={canManagePhotos || canManageDocuments} onClick={deleteSelected} />
              <ActionButton icon={Download} label="Download selected" enabled onClick={() => downloadManifest("selected")} />
              <ActionButton icon={FileDown} label="Download all" enabled onClick={() => downloadManifest("all")} />
              <ActionButton icon={ScanLine} label="Generate PDF packet" enabled onClick={openPacketPreview} />
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-5 p-5">
          <input
            ref={photoInputRef}
            className="hidden"
            type="file"
            accept="image/*"
            multiple
            onChange={(event) => registerFiles(event.target.files, "photo")}
          />
          <input
            ref={documentInputRef}
            className="hidden"
            type="file"
            multiple
            onChange={(event) => registerFiles(event.target.files, "document")}
          />

          <div className="grid gap-4 lg:grid-cols-[1fr_0.9fr]">
            <div
              className={`rounded-3xl border border-dashed px-6 py-8 text-center transition ${
                isDragging ? "border-sky-400 bg-sky-50/70" : "border-border/80 bg-muted/10"
              }`}
              onDragOver={(event) => {
                event.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(event) => {
                event.preventDefault();
                setIsDragging(false);
                registerFiles(event.dataTransfer.files, "photo");
              }}
            >
              <UploadCloud className="mx-auto h-6 w-6 text-muted-foreground" />
              <p className="mt-3 text-sm font-medium">Drag and drop photos here</p>
              <p className="mt-2 text-sm text-muted-foreground">
                Contractor upload flow is optimized for one-tap capture, stage labeling, and checklist completion.
              </p>
            </div>

            <div className="grid gap-4 rounded-3xl border border-border/70 bg-white/80 p-4 md:grid-cols-2">
              <Field label="Upload to service">
                <select
                  className="flex h-10 w-full rounded-xl border border-border bg-white/80 px-3 py-2 text-sm shadow-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
                  value={uploadServiceId}
                  onChange={(event) => setUploadServiceId(event.target.value)}
                >
                  {services.map((service) => (
                    <option key={service.id} value={service.id}>
                      {service.serviceName}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Stage">
                <select
                  className="flex h-10 w-full rounded-xl border border-border bg-white/80 px-3 py-2 text-sm shadow-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
                  value={uploadStage}
                  onChange={(event) => setUploadStage(event.target.value as (typeof stages)[number])}
                >
                  {stages.map((stage) => (
                    <option key={stage} value={stage}>
                      {stage}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Bulk label">
                <Input value={bulkLabel} onChange={(event) => setBulkLabel(event.target.value)} placeholder="Rear entry condition" />
              </Field>
              <Field label="Upload label">
                <Input
                  value={uploadLabel}
                  onChange={(event) => setUploadLabel(event.target.value)}
                  placeholder="Optional label for new files"
                />
              </Field>
            </div>
          </div>

          <div className="grid gap-4 rounded-3xl border border-border/70 bg-white/80 p-4 lg:grid-cols-[1fr_1fr_auto]">
            <Field label="Move to service">
              <select
                className="flex h-10 w-full rounded-xl border border-border bg-white/80 px-3 py-2 text-sm shadow-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
                value={targetServiceId}
                onChange={(event) => setTargetServiceId(event.target.value)}
              >
                {services.map((service) => (
                  <option key={service.id} value={service.id}>
                    {service.serviceName}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Move to stage">
              <select
                className="flex h-10 w-full rounded-xl border border-border bg-white/80 px-3 py-2 text-sm shadow-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
                value={targetStage}
                onChange={(event) => setTargetStage(event.target.value as (typeof stages)[number])}
              >
                {stages.map((stage) => (
                  <option key={stage} value={stage}>
                    {stage}
                  </option>
                ))}
              </select>
            </Field>
            <div className="rounded-2xl border border-border/60 bg-muted/10 px-4 py-3">
              <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">Selection</p>
              <p className="mt-2 text-sm font-semibold">{selectedCount} item(s)</p>
              <p className="text-xs text-muted-foreground">{totalMissingPhotos} missing required photo(s)</p>
            </div>
          </div>

          {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}
        </CardContent>
      </Card>

      <div className="space-y-4">
        {services.map((service) => {
          const servicePhotos = photoState.filter((photo) => photo.serviceId === service.id);
          const serviceDocuments = documentState.filter((document) => document.serviceId === service.id);
          const missingPhotoCount = service.requiredPhotoChecklist.reduce((total, requirement) => {
            const count = servicePhotos.filter(
              (photo) => photo.stage === requirement.stage && photo.label === requirement.label
            ).length;
            return total + Math.max(requirement.minCount - count, 0);
          }, 0);

          return (
            <Card key={service.id}>
              <CardHeader>
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div>
                    <CardTitle>{service.serviceName}</CardTitle>
                    <CardDescription>
                      {service.requiredPhotoChecklist.length} required checklist item(s) across before, during, and after stages.
                    </CardDescription>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <StatusBadge value={service.status} />
                    <Badge variant={missingPhotoCount === 0 ? "success" : "warning"}>
                      {missingPhotoCount === 0 ? "Photo complete" : `${missingPhotoCount} missing`}
                    </Badge>
                    <Badge variant="info">{serviceDocuments.length} document(s)</Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="grid gap-4 xl:grid-cols-3">
                  {stages.map((stage) => {
                    const stagePhotos = servicePhotos.filter((photo) => photo.stage === stage);
                    const stageRequirements = service.requiredPhotoChecklist.filter((requirement) => requirement.stage === stage);

                    return (
                      <div key={`${service.id}-${stage}`} className="rounded-2xl border border-border/70 bg-white/80 p-4">
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-sm font-semibold">{stage}</p>
                          <Badge variant={stagePhotos.length >= sumCounts(stageRequirements) ? "success" : "warning"}>
                            {stagePhotos.length}/{sumCounts(stageRequirements)}
                          </Badge>
                        </div>

                        <div className="mt-4 space-y-2">
                          {stageRequirements.map((requirement) => {
                            const requirementCount = stagePhotos.filter((photo) => photo.label === requirement.label).length;
                            const isMissing = requirementCount < requirement.minCount;
                            return (
                              <div
                                key={requirement.id}
                                className="flex items-start justify-between gap-3 rounded-xl border border-border/60 bg-muted/10 px-3 py-2"
                              >
                                <div>
                                  <p className="text-sm font-medium">{requirement.label}</p>
                                  <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
                                    Required x{requirement.minCount}
                                  </p>
                                </div>
                                <Badge variant={isMissing ? "warning" : "success"}>{requirementCount}</Badge>
                              </div>
                            );
                          })}
                        </div>

                        <div className="mt-4 grid gap-3">
                          {stagePhotos.length === 0 ? (
                            <div className="rounded-xl border border-dashed border-border/70 px-4 py-6 text-center text-sm text-muted-foreground">
                              No {stage.toLowerCase()} photos uploaded.
                            </div>
                          ) : (
                            stagePhotos.map((photo) => {
                              const cardId = `photo:${photo.id}`;
                              return (
                                <SelectableMediaCard
                                  key={photo.id}
                                  selected={selectedIds.includes(cardId)}
                                  onSelect={() => toggleSelection(cardId)}
                                  title={photo.label ?? photo.fileName}
                                  subtitle={photo.caption ?? "No caption provided."}
                                  primaryStatus={<StatusBadge value={photo.category} />}
                                  secondaryStatus={
                                    <Badge variant={photo.isLabeled ? "success" : "warning"}>
                                      {photo.isLabeled ? "Labeled" : "Needs label"}
                                    </Badge>
                                  }
                                  meta={[
                                    photo.fileName,
                                    format(new Date(photo.createdAt), "MMM d, yyyy h:mm a"),
                                    photo.takenAt ? `Timestamp ${format(new Date(photo.takenAt), "MMM d, h:mm a")}` : "No timestamp",
                                    photo.lastAction ?? "No local changes"
                                  ]}
                                />
                              );
                            })
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Documents</CardTitle>
          <CardDescription>Scope sheets, reports, invoice files, and QC support artifacts linked to this order.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {documentState.length === 0 ? (
            <p className="text-sm text-muted-foreground">No work-order documents attached yet.</p>
          ) : (
            documentState.map((document) => {
              const cardId = `document:${document.id}`;
              return (
                <SelectableMediaCard
                  key={document.id}
                  selected={selectedIds.includes(cardId)}
                  onSelect={() => toggleSelection(cardId)}
                  title={document.label ?? document.fileName}
                  subtitle={document.fileKey}
                  primaryStatus={<StatusBadge value={document.category} />}
                  secondaryStatus={<StatusBadge value={document.visibility} />}
                  meta={[
                    getServiceName(services, document.serviceId),
                    `Uploaded by ${document.uploaderName}`,
                    format(new Date(document.createdAt), "MMM d, yyyy h:mm a"),
                    document.lastAction ?? "No local changes"
                  ]}
                />
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function ActionButton({
  icon: Icon,
  label,
  enabled,
  onClick
}: {
  icon: typeof ImagePlus;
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

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      {children}
    </div>
  );
}

function SelectableMediaCard({
  selected,
  onSelect,
  title,
  subtitle,
  primaryStatus,
  secondaryStatus,
  meta
}: {
  selected: boolean;
  onSelect: () => void;
  title: string;
  subtitle: string;
  primaryStatus: ReactNode;
  secondaryStatus?: ReactNode;
  meta: string[];
}) {
  return (
    <div className={`rounded-2xl border p-4 transition ${selected ? "border-sky-300 bg-sky-50/60" : "border-border/70 bg-white"}`}>
      <div className="flex items-start gap-3">
        <input checked={selected} className="mt-1 h-4 w-4 rounded border-border" type="checkbox" onChange={onSelect} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-medium">{title}</p>
              <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {primaryStatus}
              {secondaryStatus}
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-3 text-xs uppercase tracking-[0.14em] text-muted-foreground">
            {meta.map((item) => (
              <span key={`${title}-${item}`}>{item}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function getServiceName(services: WorkOrderDetailService[], serviceId?: string | null) {
  if (!serviceId) {
    return "General work order";
  }

  return services.find((service) => service.id === serviceId)?.serviceName ?? "Unknown service";
}

function sumCounts(requirements: WorkOrderDetailService["requiredPhotoChecklist"]) {
  return requirements.reduce((total, requirement) => total + requirement.minCount, 0);
}

function downloadTextFile(fileName: string, body: string) {
  const blob = new Blob([body], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
