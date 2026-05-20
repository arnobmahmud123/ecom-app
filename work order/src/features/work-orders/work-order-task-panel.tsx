"use client";

import type { ReactNode } from "react";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { CheckCircle2, Plus, Users } from "lucide-react";

import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { WorkOrderTaskPriority, WorkOrderTaskStatus } from "@/features/work-orders/domain";
import type { WorkOrderTaskAssigneeOption, WorkOrderDetailTask } from "@/server/work-orders";

type WorkOrderTaskPanelProps = {
  workOrderId: string;
  tasks: WorkOrderDetailTask[];
  canManageTasks: boolean;
  assignees: WorkOrderTaskAssigneeOption[];
  composerOpen?: boolean;
  onComposerOpenChange?: (open: boolean) => void;
};

const taskPriorities: WorkOrderTaskPriority[] = ["LOW", "MEDIUM", "HIGH"];
const taskStatuses: WorkOrderTaskStatus[] = ["OPEN", "IN_PROGRESS", "BLOCKED", "COMPLETE", "CANCELLED"];

export function WorkOrderTaskPanel({
  workOrderId,
  tasks,
  canManageTasks,
  assignees,
  composerOpen = false,
  onComposerOpenChange
}: WorkOrderTaskPanelProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [assignedToId, setAssignedToId] = useState("");
  const [priority, setPriority] = useState<WorkOrderTaskPriority>("MEDIUM");
  const [status, setStatus] = useState<WorkOrderTaskStatus>("OPEN");
  const [dueAt, setDueAt] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (composerOpen) {
      setMessage(null);
      setError(null);
    }
  }, [composerOpen]);

  const openTasks = tasks.filter((task) => task.status !== "COMPLETE" && task.status !== "CANCELLED");

  return (
    <Card id="work-order-tasks" className="scroll-mt-28">
      <CardHeader>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <CardTitle>Embedded tasking</CardTitle>
            <CardDescription>
              Keep follow-up, corrections, and internal ownership tied to the case file instead of leaving the record.
            </CardDescription>
          </div>
          {canManageTasks ? (
            <Button
              type="button"
              variant={composerOpen ? "secondary" : "outline"}
              onClick={() => onComposerOpenChange?.(!composerOpen)}
            >
              <Plus className="h-4 w-4" />
              {composerOpen ? "Hide composer" : "New task"}
            </Button>
          ) : null}
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-3 md:grid-cols-3">
          <SummaryChip label="Open tasks" value={`${openTasks.length}`} />
          <SummaryChip label="Completed" value={`${tasks.filter((task) => task.status === "COMPLETE").length}`} />
          <SummaryChip label="Assigned" value={`${tasks.filter((task) => task.assignedToName).length}`} />
        </div>

        {canManageTasks && composerOpen ? (
          <form
            className="space-y-4 rounded-3xl border border-border/70 bg-muted/10 p-4"
            onSubmit={(event) => {
              event.preventDefault();

              startTransition(async () => {
                setMessage(null);
                setError(null);

                const response = await fetch(`/api/work-orders/${workOrderId}/tasks`, {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json"
                  },
                  body: JSON.stringify({
                    title,
                    description,
                    assignedToId,
                    priority,
                    status,
                    dueAt
                  })
                });

                const payload = await response.json();

                if (!response.ok) {
                  setError(payload.message ?? "Unable to create task.");
                  return;
                }

                setTitle("");
                setDescription("");
                setAssignedToId("");
                setPriority("MEDIUM");
                setStatus("OPEN");
                setDueAt("");
                setMessage(payload.message ?? "Task created.");
                onComposerOpenChange?.(false);
                router.refresh();
              });
            }}
          >
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Task title">
                <Input
                  value={title}
                  placeholder="Call contractor for revised ETA"
                  onChange={(event) => setTitle(event.target.value)}
                />
              </Field>

              <Field label="Assignee">
                <select
                  className="flex h-10 w-full rounded-xl border border-border bg-white/80 px-3 py-2 text-sm shadow-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
                  value={assignedToId}
                  onChange={(event) => setAssignedToId(event.target.value)}
                >
                  <option value="">Unassigned</option>
                  {assignees.map((assignee) => (
                    <option key={assignee.id} value={assignee.id}>
                      {assignee.name} ({assignee.roles.map((role) => role.replaceAll("_", " ")).join(", ")})
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <Field label="Description">
              <Textarea
                value={description}
                placeholder="Add the exact follow-up required for this case."
                onChange={(event) => setDescription(event.target.value)}
              />
            </Field>

            <div className="grid gap-4 md:grid-cols-3">
              <Field label="Priority">
                <select
                  className="flex h-10 w-full rounded-xl border border-border bg-white/80 px-3 py-2 text-sm shadow-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
                  value={priority}
                  onChange={(event) => setPriority(event.target.value as WorkOrderTaskPriority)}
                >
                  {taskPriorities.map((option) => (
                    <option key={option} value={option}>
                      {option.replaceAll("_", " ")}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Status">
                <select
                  className="flex h-10 w-full rounded-xl border border-border bg-white/80 px-3 py-2 text-sm shadow-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
                  value={status}
                  onChange={(event) => setStatus(event.target.value as WorkOrderTaskStatus)}
                >
                  {taskStatuses.map((option) => (
                    <option key={option} value={option}>
                      {option.replaceAll("_", " ")}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Due at">
                <Input value={dueAt} type="datetime-local" onChange={(event) => setDueAt(event.target.value)} />
              </Field>
            </div>

            {error ? <p className="text-sm text-rose-600">{error}</p> : null}
            {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}

            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={isPending || title.trim().length < 3}>
                {isPending ? "Saving..." : "Create task"}
              </Button>
              <Button type="button" variant="ghost" onClick={() => onComposerOpenChange?.(false)}>
                Cancel
              </Button>
            </div>
          </form>
        ) : null}

        <div className="space-y-3">
          {tasks.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-border/70 px-5 py-8 text-center">
              <p className="text-sm font-medium">No tasks recorded yet.</p>
              <p className="mt-2 text-sm text-muted-foreground">
                Use tasks to keep office-side follow-up connected to the order timeline.
              </p>
            </div>
          ) : (
            tasks.map((task) => (
              <div key={task.id} className="rounded-3xl border border-border/70 bg-white/80 p-4">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium">{task.title}</p>
                      {task.status === "COMPLETE" ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : null}
                    </div>
                    <p className="text-sm text-muted-foreground">{task.description ?? "No description."}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <StatusBadge value={task.status} />
                    <StatusBadge value={task.priority} />
                  </div>
                </div>

                <div className="mt-4 grid gap-3 md:grid-cols-3">
                  <TaskMeta
                    icon={<Users className="h-4 w-4" />}
                    label="Assignee"
                    value={task.assignedToName ?? "Unassigned"}
                  />
                  <TaskMeta label="Due" value={formatDate(task.dueAt)} />
                  <TaskMeta label="Created" value={`${formatDate(task.createdAt)} by ${task.createdByName}`} />
                </div>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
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

function SummaryChip({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border/70 bg-white/80 p-4">
      <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">{label}</p>
      <p className="mt-2 text-2xl font-semibold">{value}</p>
    </div>
  );
}

function TaskMeta({
  label,
  value,
  icon
}: {
  label: string;
  value: string;
  icon?: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-border/70 bg-muted/15 p-3">
      <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">{label}</p>
      <p className="mt-2 flex items-center gap-2 text-sm font-medium">
        {icon}
        {value}
      </p>
    </div>
  );
}

function formatDate(value?: string | null) {
  if (!value) {
    return "N/A";
  }

  return format(new Date(value), "MMM d, yyyy h:mm a");
}
