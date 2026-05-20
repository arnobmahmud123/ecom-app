import { format } from "date-fns";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/shared/status-badge";

type TimelineEvent = {
  id: string;
  fromStatus: string | null;
  toStatus: string;
  reason?: string | null;
  createdAt: string;
  actorName?: string;
};

export function StatusTimeline({ events }: { events: TimelineEvent[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Status History</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        {events.map((event) => (
          <div key={event.id} className="relative pl-8">
            <div className="absolute left-0 top-1.5 h-3 w-3 rounded-full bg-primary" />
            <div className="absolute left-[5px] top-5 h-[calc(100%+8px)] w-px bg-border last:hidden" />
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge value={event.toStatus} />
              {event.fromStatus ? (
                <p className="text-sm text-muted-foreground">from {event.fromStatus.replaceAll("_", " ")}</p>
              ) : null}
            </div>
            <p className="mt-2 text-sm">
              {event.reason ?? "Status updated"}
              {event.actorName ? <span className="text-muted-foreground"> by {event.actorName}</span> : null}
            </p>
            <p className="mt-1 text-xs uppercase tracking-[0.16em] text-muted-foreground">
              {format(new Date(event.createdAt), "MMM d, yyyy h:mm a")}
            </p>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
