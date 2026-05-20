"use client";

import { useMemo, useState, useTransition } from "react";
import { format } from "date-fns";
import { Loader2, RotateCcw, Rocket, UploadCloud } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";

const reviewActions = [
  { value: "APPROVE", label: "Approve" },
  { value: "REJECT", label: "Reject" },
  { value: "MARK_DUPLICATE", label: "Mark duplicate" },
  { value: "MERGE", label: "Merge" },
  { value: "PUBLISH", label: "Bulk publish" },
] as const;

export type CatalogReviewPanelProps = {
  cards: {
    jobs: number;
    queuedRecords: number;
    stagedRecords: number;
    approvedRecords: number;
    publishedRecords: number;
    failedRecords: number;
    liveCatalog: number;
  };
  jobs: Array<{
    id: string;
    source: string;
    status: string;
    totalRecords: number;
    processed: number;
    staged: number;
    approved: number;
    published: number;
    failed: number;
    createdAt: string | Date;
    finishedAt: string | Date | null;
    _count: {
      rawRecords: number;
      stagingRows: number;
      logs: number;
      publishLogs: number;
    };
  }>;
  rows: Array<{
    id: string;
    source: string;
    brandName: string;
    genericName: string;
    manufacturerName: string;
    strength: string | null;
    dosageForm: string | null;
    status: string;
    duplicateKey: string;
    reviewNotes: string | null;
    createdAt: string | Date;
    changeSummary: unknown;
    duplicateMedicine: { id: string; canonicalName: string; slug: string; manufacturer: { name: string } } | null;
    mergeTargetMedicine: { id: string; canonicalName: string; slug: string } | null;
    publishedMedicine: { id: string; canonicalName: string; slug: string } | null;
    logs: Array<{ id: string; level: string; message: string; createdAt: string | Date }>;
  }>;
};

export function CatalogReviewPanel({ cards, jobs, rows }: CatalogReviewPanelProps) {
  const router = useRouter();
  const [urls, setUrls] = useState("");
  const [notes, setNotes] = useState("");
  const [duplicateMedicineId, setDuplicateMedicineId] = useState("");
  const [mergeTargetMedicineId, setMergeTargetMedicineId] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isPending, startTransition] = useTransition();
  const allSelected = useMemo(() => rows.length > 0 && selectedIds.length === rows.length, [rows.length, selectedIds.length]);

  const toggleAll = () => {
    setSelectedIds((current) => (current.length === rows.length ? [] : rows.map((row) => row.id)));
  };

  const toggleOne = (id: string) => {
    setSelectedIds((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  };

  const submitImport = () => {
    const parsedUrls = urls
      .split(/\r?\n/)
      .map((item) => item.trim())
      .filter(Boolean);

    if (!parsedUrls.length) {
      toast.error("Add at least one source URL.");
      return;
    }

    startTransition(async () => {
      const response = await fetch("/api/admin/catalog/imports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: "MEDEX",
          urls: parsedUrls,
          processNow: true,
          batchSize: 25,
          maxAttempts: 3,
          maxConcurrency: 2,
          delayMs: 600,
        }),
      });

      if (!response.ok) {
        toast.error("Catalog import queue request failed.");
        return;
      }

      setUrls("");
      toast.success("Import job queued.");
      router.refresh();
    });
  };

  const runReviewAction = (action: (typeof reviewActions)[number]["value"]) => {
    if (!selectedIds.length) {
      toast.error("Select at least one staging record.");
      return;
    }

    startTransition(async () => {
      const response = await fetch("/api/admin/catalog/review", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          recordIds: selectedIds,
          notes: notes || undefined,
          duplicateMedicineId: duplicateMedicineId || undefined,
          mergeTargetMedicineId: mergeTargetMedicineId || undefined,
        }),
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { message?: string } | null;
        toast.error(payload?.message ?? "Review action failed.");
        return;
      }

      setSelectedIds([]);
      setNotes("");
      if (action === "MARK_DUPLICATE") setDuplicateMedicineId("");
      if (action === "MERGE") setMergeTargetMedicineId("");
      toast.success(`${action.replaceAll("_", " ")} completed.`);
      router.refresh();
    });
  };

  const runJobAction = (jobId: string, action: "PROCESS" | "RESUME" | "ROLLBACK") => {
    startTransition(async () => {
      const response = await fetch("/api/admin/catalog/imports", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobId,
          action,
          maxConcurrency: 2,
          delayMs: 600,
          limit: 25,
        }),
      });

      if (!response.ok) {
        toast.error(`${action} failed for the selected job.`);
        return;
      }

      toast.success(`${action} completed.`);
      router.refresh();
    });
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Import Jobs", value: cards.jobs },
          { label: "Staging Records", value: cards.stagedRecords },
          { label: "Approved", value: cards.approvedRecords },
          { label: "Published Catalog", value: cards.liveCatalog },
        ].map((card) => (
          <Card key={card.label}>
            <CardHeader className="pb-2">
              <CardDescription>{card.label}</CardDescription>
              <CardTitle className="text-3xl text-slate-950 dark:text-white">{card.value}</CardTitle>
            </CardHeader>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Queue New Import</CardTitle>
          <CardDescription>Paste source URLs. New jobs write to raw and staging tables only.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Textarea
            value={urls}
            onChange={(event) => setUrls(event.target.value)}
            placeholder={"https://medex.com.bd/brands/123/example\nhttps://medex.com.bd/brands/456/example"}
            className="min-h-32"
          />
          <div className="flex justify-end">
            <Button type="button" onClick={submitImport} disabled={isPending}>
              {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4" />}
              <span className="ml-2">Queue and process</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Import Jobs</CardTitle>
          <CardDescription>Retry, resume, or rollback by job ID.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {jobs.map((job) => (
            <div key={job.id} className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
              <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-slate-950 dark:text-white">{job.source}</p>
                    <Badge variant={job.status === "COMPLETED" ? "default" : job.status === "FAILED" ? "danger" : "warning"}>{job.status}</Badge>
                    <Badge variant="outline">{job.id.slice(0, 8)}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                    {job.processed}/{job.totalRecords} processed, {job.published} published, {job.failed} failed.
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Created {format(new Date(job.createdAt), "dd MMM yyyy, hh:mm a")}
                    {job.finishedAt ? ` • Finished ${format(new Date(job.finishedAt), "dd MMM yyyy, hh:mm a")}` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => runJobAction(job.id, "PROCESS")} disabled={isPending}>
                    <Rocket className="h-4 w-4" />
                    <span className="ml-2">Process</span>
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={() => runJobAction(job.id, "RESUME")} disabled={isPending}>
                    <Loader2 className="h-4 w-4" />
                    <span className="ml-2">Resume</span>
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={() => runJobAction(job.id, "ROLLBACK")} disabled={isPending}>
                    <RotateCcw className="h-4 w-4" />
                    <span className="ml-2">Rollback</span>
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Staging Review</CardTitle>
          <CardDescription>Approve, reject, merge, or bulk publish staged records.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 lg:grid-cols-[1fr_1fr_1fr_auto_auto_auto_auto_auto]">
            <Textarea value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Review notes" className="min-h-20" />
            <Input value={duplicateMedicineId} onChange={(event) => setDuplicateMedicineId(event.target.value)} placeholder="Duplicate medicine ID" />
            <Input value={mergeTargetMedicineId} onChange={(event) => setMergeTargetMedicineId(event.target.value)} placeholder="Merge target medicine ID" />
            {reviewActions.map((action) => (
              <Button key={action.value} type="button" variant={action.value === "PUBLISH" ? "default" : "outline"} onClick={() => runReviewAction(action.value)} disabled={isPending}>
                {action.label}
              </Button>
            ))}
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10">
                  <input type="checkbox" checked={allSelected} onChange={toggleAll} aria-label="Select all staging rows" />
                </TableHead>
                <TableHead>Medicine</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Duplicate / Merge</TableHead>
                <TableHead>Change summary</TableHead>
                <TableHead>Recent logs</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>
                    <input type="checkbox" checked={selectedIds.includes(row.id)} onChange={() => toggleOne(row.id)} aria-label={`Select ${row.brandName}`} />
                  </TableCell>
                  <TableCell>
                    <div>
                      <p className="font-medium text-slate-950 dark:text-white">{row.brandName}</p>
                      <p className="text-xs text-slate-600 dark:text-slate-400">{row.genericName} • {row.manufacturerName}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-500">{[row.strength, row.dosageForm].filter(Boolean).join(" • ") || row.duplicateKey}</p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={row.status === "PUBLISHED" ? "default" : row.status === "REJECTED" ? "danger" : row.status === "APPROVED" ? "secondary" : "warning"}>
                      {row.status}
                    </Badge>
                    {row.reviewNotes ? <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">{row.reviewNotes}</p> : null}
                  </TableCell>
                  <TableCell>
                    {row.duplicateMedicine ? (
                      <div className="text-xs text-slate-700 dark:text-slate-300">
                        <p className="font-medium">Duplicate</p>
                        <p>{row.duplicateMedicine.canonicalName}</p>
                        <p>{row.duplicateMedicine.manufacturer.name}</p>
                      </div>
                    ) : row.mergeTargetMedicine ? (
                      <div className="text-xs text-slate-700 dark:text-slate-300">
                        <p className="font-medium">Merge target</p>
                        <p>{row.mergeTargetMedicine.canonicalName}</p>
                      </div>
                    ) : row.publishedMedicine ? (
                      <div className="text-xs text-slate-700 dark:text-slate-300">
                        <p className="font-medium">Published</p>
                        <p>{row.publishedMedicine.canonicalName}</p>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-500 dark:text-slate-400">No target set</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {Array.isArray(row.changeSummary) && row.changeSummary.length ? (
                      <div className="flex flex-wrap gap-1">
                        {row.changeSummary.map((field) => (
                          <Badge key={String(field)} variant="outline">{String(field)}</Badge>
                        ))}
                      </div>
                    ) : (
                      <span className="text-xs text-slate-500 dark:text-slate-400">New record or no detected changes</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
                      {row.logs.length ? row.logs.map((log) => (
                        <div key={log.id}>
                          <p className="font-medium text-slate-900 dark:text-white">{log.level}</p>
                          <p>{log.message}</p>
                        </div>
                      )) : <span>No logs</span>}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
