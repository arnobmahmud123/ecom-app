"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function WorkOrderAttachmentForm({ workOrderId }: { workOrderId: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [category, setCategory] = useState("DOCUMENT");
  const [fileName, setFileName] = useState("");
  const [fileType, setFileType] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      className="space-y-4 rounded-2xl border border-border/80 bg-white/70 p-4"
      onSubmit={(event) => {
        event.preventDefault();

        startTransition(async () => {
          setMessage(null);
          setError(null);

          const response = await fetch(`/api/work-orders/${workOrderId}/attachments`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              category,
              fileName,
              fileType
            })
          });

          const payload = await response.json();

          if (!response.ok) {
            setError(payload.message ?? "Unable to register attachment.");
            return;
          }

          setFileName("");
          setFileType("");
          setMessage(payload.message ?? "Attachment registered.");
          router.refresh();
        });
      }}
    >
      <div className="grid gap-4 md:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="attachmentCategory">Category</Label>
          <select
            id="attachmentCategory"
            className="flex h-10 w-full rounded-xl border border-border bg-white/80 px-3 py-2 text-sm shadow-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          >
            <option value="DOCUMENT">Document</option>
            <option value="IMPORT">Import</option>
            <option value="BID">Bid</option>
            <option value="QC">QC</option>
            <option value="REPORT">Report</option>
            <option value="INVOICE">Invoice</option>
            <option value="SCOPE">Scope</option>
            <option value="OTHER">Other</option>
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="attachmentName">File name</Label>
          <Input
            id="attachmentName"
            value={fileName}
            placeholder="completion-package.pdf"
            onChange={(event) => setFileName(event.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="attachmentType">MIME type</Label>
          <Input
            id="attachmentType"
            value={fileType}
            placeholder="application/pdf"
            onChange={(event) => setFileType(event.target.value)}
          />
        </div>
      </div>

      {error ? <p className="text-sm text-rose-600">{error}</p> : null}
      {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}

      <Button type="submit" disabled={isPending}>
        {isPending ? "Saving..." : "Register attachment"}
      </Button>
    </form>
  );
}
