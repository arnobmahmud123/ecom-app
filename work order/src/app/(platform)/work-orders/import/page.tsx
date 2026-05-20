import { requirePermission } from "@/auth/access";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { demoImportBatches } from "@/server/demo-data";

export default async function ImportWorkOrdersPage() {
  await requirePermission("work-orders.create");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Import Orders"
        description="Batch-import intake workspace for CSV, API, email, and manual files. This is the operational entry point for importer users."
      />

      <Card>
        <CardHeader>
          <CardTitle>Recent import batches</CardTitle>
          <CardDescription>Demo-safe import history until the full importer UI is wired in.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {demoImportBatches.map((batch) => (
            <div key={batch.id} className="rounded-2xl border border-border/70 bg-white/80 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-medium">{batch.fileName}</p>
                  <p className="text-sm text-muted-foreground">
                    Source {batch.source} • {batch.successfulRecords}/{batch.totalRecords} successful
                  </p>
                </div>
                <Badge variant={batch.status === "FAILED" ? "danger" : batch.status === "PROCESSING" ? "warning" : "info"}>
                  {batch.status.replaceAll("_", " ")}
                </Badge>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
