import { format } from "date-fns";

import { StatusBadge } from "@/components/shared/status-badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { WorkOrderActivityFeedItem } from "@/server/work-orders";

export function WorkOrderActivityFeed({ items }: { items: WorkOrderActivityFeedItem[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Activity history</CardTitle>
        <CardDescription>Unified timeline of status changes, messages, tasks, client sync events, and audits.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">No activity has been recorded yet.</p>
        ) : (
          items.map((item) => (
            <div key={item.id} className="relative pl-8">
              <div className="absolute left-0 top-1.5 h-3 w-3 rounded-full bg-primary" />
              <div className="absolute left-[5px] top-5 h-[calc(100%+12px)] w-px bg-border last:hidden" />
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge value={item.type.toUpperCase()} />
                {item.status ? <StatusBadge value={item.status} /> : null}
              </div>
              <p className="mt-2 text-sm font-medium">{item.title}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {item.description}
                {item.actorName ? <span className="text-foreground"> by {item.actorName}</span> : null}
              </p>
              <p className="mt-2 text-xs uppercase tracking-[0.16em] text-muted-foreground">
                {format(new Date(item.createdAt), "MMM d, yyyy h:mm a")}
              </p>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
