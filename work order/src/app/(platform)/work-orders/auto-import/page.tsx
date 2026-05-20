import { requirePermission } from "@/auth/access";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const feeds = [
  {
    id: "atlas-morning",
    label: "Atlas Morning Feed",
    schedule: "Daily at 7:00 AM ET",
    status: "ACTIVE",
    mode: "CSV + email watcher"
  },
  {
    id: "mcs-api",
    label: "MCS API Intake",
    schedule: "Hourly",
    status: "QUEUED",
    mode: "API poller"
  },
  {
    id: "cyprexx-manual",
    label: "Cyprexx Manual Drop",
    schedule: "On demand",
    status: "PAUSED",
    mode: "SFTP landing zone"
  }
];

export default async function AutoImportWorkOrdersPage() {
  await requirePermission("work-orders.create");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Auto Import Orders"
        description="Scheduled intake feeds for recurring client imports. Worker/queue execution is the next phase; this page anchors the operational model now."
      />

      <div className="grid gap-4 xl:grid-cols-3">
        {feeds.map((feed) => (
          <Card key={feed.id}>
            <CardHeader>
              <div className="flex items-center justify-between gap-3">
                <CardTitle>{feed.label}</CardTitle>
                <Badge variant={feed.status === "ACTIVE" ? "success" : feed.status === "QUEUED" ? "warning" : "default"}>
                  {feed.status}
                </Badge>
              </div>
              <CardDescription>{feed.mode}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-muted-foreground">
              <p>Schedule: {feed.schedule}</p>
              <p>Feed wiring: placeholder until BullMQ-driven ingestion is connected.</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
