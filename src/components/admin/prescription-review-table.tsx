"use client";

import { useState, useTransition } from "react";
import { format } from "date-fns";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";

export type PrescriptionReviewTableProps = {
  counts: Array<{ status: string; _count: { status: number } }>;
  items: Array<{
    id: string;
    status: string;
    fileUrl: string;
    note: string | null;
    pharmacistNote: string | null;
    expiresAt: string | Date | null;
    createdAt: string | Date;
    user: { id: string; name: string; email: string | null; phone: string | null };
    reviewedBy: { id: string; name: string; role: string } | null;
    items: Array<{ id: string; quantity: number; product: { id: string; name: string; slug: string; strength: string | null } }>;
    orders: Array<{ id: string; orderNo: string; status: string; placedAt: string | Date }>;
  }>;
};

export function PrescriptionReviewTable({ counts, items }: PrescriptionReviewTableProps) {
  const router = useRouter();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [expiresAt, setExpiresAt] = useState<Record<string, string>>({});
  const [isPending, startTransition] = useTransition();

  const updateSubmission = (id: string, status: "APPROVED" | "REJECTED") => {
    startTransition(async () => {
      const response = await fetch(`/api/admin/prescriptions/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          pharmacistNote: notes[id] || undefined,
          expiresAt: status === "APPROVED" && expiresAt[id] ? new Date(expiresAt[id]).toISOString() : undefined,
        }),
      });

      if (!response.ok) {
        toast.error("Prescription review update failed.");
        return;
      }

      toast.success(`Prescription ${status.toLowerCase()}.`);
      router.refresh();
    });
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        {counts.map((item) => (
          <Card key={item.status}>
            <CardHeader className="pb-2">
              <CardDescription>{item.status}</CardDescription>
              <CardTitle className="text-3xl text-slate-950 dark:text-white">{item._count.status}</CardTitle>
            </CardHeader>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Prescription Approval Queue</CardTitle>
          <CardDescription>Approve only after the uploaded prescription covers the current Rx items and strength.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Customer</TableHead>
                <TableHead>Submitted items</TableHead>
                <TableHead>File</TableHead>
                <TableHead>Review</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((submission) => (
                <TableRow key={submission.id}>
                  <TableCell>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium text-slate-950 dark:text-white">{submission.user.name}</p>
                        <Badge variant={submission.status === "APPROVED" ? "default" : submission.status === "REJECTED" ? "danger" : "warning"}>{submission.status}</Badge>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400">{submission.user.email ?? submission.user.phone ?? submission.user.id}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-500">Submitted {format(new Date(submission.createdAt), "dd MMM yyyy, hh:mm a")}</p>
                      {submission.reviewedBy ? (
                        <p className="text-xs text-slate-500 dark:text-slate-500">Reviewed by {submission.reviewedBy.name}</p>
                      ) : null}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                      {submission.items.map((item) => (
                        <div key={item.id}>
                          <p className="font-medium">{item.product.name}</p>
                          <p>Qty {item.quantity}{item.product.strength ? ` • ${item.product.strength}` : ""}</p>
                        </div>
                      ))}
                      {submission.note ? <p className="rounded-xl bg-slate-50 p-2 dark:bg-slate-900">{submission.note}</p> : null}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                      <a href={submission.fileUrl} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 hover:underline dark:text-emerald-300">
                        Open prescription
                      </a>
                      {submission.orders.length ? submission.orders.map((order) => (
                        <p key={order.id}>{order.orderNo} • {order.status}</p>
                      )) : <span>No linked orders yet</span>}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-3">
                      <Textarea
                        value={notes[submission.id] ?? submission.pharmacistNote ?? ""}
                        onChange={(event) => setNotes((current) => ({ ...current, [submission.id]: event.target.value }))}
                        placeholder="Pharmacist note"
                        className="min-h-20"
                      />
                      <Input
                        type="datetime-local"
                        value={expiresAt[submission.id] ?? ""}
                        onChange={(event) => setExpiresAt((current) => ({ ...current, [submission.id]: event.target.value }))}
                      />
                      <div className="flex gap-2">
                        <Button type="button" size="sm" onClick={() => updateSubmission(submission.id, "APPROVED")} disabled={isPending}>
                          Approve
                        </Button>
                        <Button type="button" size="sm" variant="outline" onClick={() => updateSubmission(submission.id, "REJECTED")} disabled={isPending}>
                          Reject
                        </Button>
                      </div>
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
