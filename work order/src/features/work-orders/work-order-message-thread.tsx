import { format } from "date-fns";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/shared/status-badge";
import type { WorkOrderDetailNote } from "@/server/work-orders";

export function WorkOrderMessageThread({ notes }: { notes: WorkOrderDetailNote[] }) {
  const topLevelThreads = notes
    .filter((note) => note.parentId === null)
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Messages and notes</CardTitle>
        <CardDescription>
          Threaded internal and external communication tied directly to this work order record.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {topLevelThreads.length === 0 ? (
          <p className="text-sm text-muted-foreground">No messages or notes recorded yet.</p>
        ) : (
          topLevelThreads.map((thread) => {
            const replies = notes
              .filter((note) => note.parentId === thread.id)
              .sort((left, right) => left.createdAt.localeCompare(right.createdAt));

            return (
              <div key={thread.id} className="rounded-3xl border border-border/70 bg-white/80 p-5">
                <ThreadMessage note={thread} isReply={false} />
                {replies.length > 0 ? (
                  <div className="mt-4 border-l border-border/70 pl-4">
                    <div className="space-y-4">
                      {replies.map((reply) => (
                        <ThreadMessage key={reply.id} note={reply} isReply />
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}

function ThreadMessage({ note, isReply }: { note: WorkOrderDetailNote; isReply: boolean }) {
  return (
    <div className={isReply ? "rounded-2xl border border-border/60 bg-muted/10 p-4" : ""}>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold">{note.authorName}</p>
            <StatusBadge value={note.visibility} />
            <Badge variant={note.kind === "MESSAGE" ? "info" : "default"}>{note.kind}</Badge>
          </div>
          {note.subject ? <p className="text-base font-medium">{note.subject}</p> : null}
          <p className="text-sm text-muted-foreground">{note.body}</p>
        </div>

        <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
          {format(new Date(note.createdAt), "MMM d, yyyy h:mm a")}
        </p>
      </div>

      {note.attachments.length > 0 ? (
        <div className="mt-4 flex flex-wrap gap-2">
          {note.attachments.map((attachment) => (
            <Badge key={attachment.id} variant="default">
              {attachment.fileName}
            </Badge>
          ))}
        </div>
      ) : null}
    </div>
  );
}
