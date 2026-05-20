"use client";

import { useState } from "react";
import { format } from "date-fns";
import { RotateCw } from "lucide-react";

import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { WorkOrderDetailClientSyncLog } from "@/server/work-orders";

export function WorkOrderClientSyncPanel({
  syncLogs,
  canResubmit
}: {
  syncLogs: WorkOrderDetailClientSyncLog[];
  canResubmit: boolean;
}) {
  const [message, setMessage] = useState<string | null>(null);

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <CardTitle>Client sync</CardTitle>
            <CardDescription>Submission attempts, export events, and response tracking for client-facing integrations.</CardDescription>
          </div>
          <Button
            size="sm"
            variant="outline"
            type="button"
            disabled={!canResubmit}
            onClick={() => setMessage("Manual resubmit is scaffolded here. Queue integration wiring is the next step.")}
          >
            <RotateCw className="h-4 w-4" />
            Manual resubmit
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}

        {syncLogs.length === 0 ? (
          <p className="text-sm text-muted-foreground">No sync logs recorded yet.</p>
        ) : (
          syncLogs.map((log) => (
            <div key={log.id} className="rounded-2xl border border-border/70 bg-white/80 p-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="font-medium">{log.type.replaceAll("_", " ")}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {log.initiatedByName ?? "System"} initiated this sync attempt.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <StatusBadge value={log.status} />
                  {log.exportReference ? <StatusBadge value="EXPORTED" /> : null}
                </div>
              </div>

              <div className="mt-4 grid gap-3 md:grid-cols-2">
                <SummaryBlock
                  title="Request summary"
                  body={log.requestSummary ? JSON.stringify(log.requestSummary, null, 2) : "No request payload captured."}
                />
                <SummaryBlock
                  title="Response summary"
                  body={
                    log.errorSummary
                      ? log.errorSummary
                      : log.responseSummary
                        ? JSON.stringify(log.responseSummary, null, 2)
                        : "No response returned yet."
                  }
                />
              </div>

              <p className="mt-4 text-xs uppercase tracking-[0.16em] text-muted-foreground">
                Attempted {format(new Date(log.attemptedAt), "MMM d, yyyy h:mm a")}
                {log.completedAt ? ` • Completed ${format(new Date(log.completedAt), "MMM d, yyyy h:mm a")}` : ""}
                {log.exportReference ? ` • Export ${log.exportReference}` : ""}
              </p>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}

function SummaryBlock({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-2xl border border-border/60 bg-muted/10 p-4">
      <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">{title}</p>
      <pre className="mt-3 whitespace-pre-wrap break-words text-sm text-muted-foreground">{body}</pre>
    </div>
  );
}
