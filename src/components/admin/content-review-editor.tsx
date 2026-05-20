"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ExternalLink, Loader2, MessageSquareWarning, Pill, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

type ContentReviewEditorProps = {
  productId: string;
  productName: string;
  slug: string;
  companyName: string;
  genericName: string;
  strength?: string | null;
  dosageForm?: string | null;
  source: string;
  sourceUrl?: string | null;
  primaryImage?: string | null;
  existingIndications?: string | null;
  reviewStatus: "NONE" | "PENDING" | "REVIEWED";
  reviewNotes?: string | null;
};

const statusOptions: Array<{ value: ContentReviewEditorProps["reviewStatus"]; label: string }> = [
  { value: "PENDING", label: "Pending" },
  { value: "REVIEWED", label: "Reviewed" },
  { value: "NONE", label: "Clear" },
];

export function ContentReviewEditor(props: ContentReviewEditorProps) {
  const router = useRouter();
  const [status, setStatus] = useState<ContentReviewEditorProps["reviewStatus"]>(props.reviewStatus);
  const [indications, setIndications] = useState(props.existingIndications ?? "");
  const [notes, setNotes] = useState(props.reviewNotes ?? "");
  const [isPending, startTransition] = useTransition();

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-950">
      <div className="flex flex-col gap-4 xl:flex-row">
        <div className="flex gap-4">
          <div className="relative h-24 w-24 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900">
            <Image
              src={props.primaryImage ?? "/images/medicine-placeholder.svg"}
              alt={props.productName}
              fill
              sizes="96px"
              className="object-contain p-2"
            />
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={status === "REVIEWED" ? "default" : "warning"}>{status}</Badge>
              <Badge variant="outline">{props.source}</Badge>
              {props.strength ? <Badge variant="secondary">{props.strength}</Badge> : null}
              {props.dosageForm ? <Badge variant="secondary">{props.dosageForm}</Badge> : null}
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Pill className="h-4 w-4 text-emerald-600" />
                <p className="text-base font-semibold text-slate-950 dark:text-white">{props.productName}</p>
              </div>
              <p className="text-sm text-slate-700 dark:text-slate-300">{props.genericName}</p>
              <p className="text-sm text-slate-600 dark:text-slate-400">{props.companyName}</p>
            </div>

            <div className="flex flex-wrap gap-3 text-xs text-slate-600 dark:text-slate-400">
              <Link href={`/products/${props.slug}`} className="inline-flex items-center gap-1 hover:text-emerald-600">
                <ShieldCheck className="h-3.5 w-3.5" />
                View product
              </Link>
              {props.sourceUrl ? (
                <a
                  href={props.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 hover:text-emerald-600"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Source page
                </a>
              ) : null}
            </div>
          </div>
        </div>

        <div className="grid flex-1 gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-3 dark:border-amber-900/40 dark:bg-amber-950/20">
            <div className="mb-2 flex items-center gap-2">
              <MessageSquareWarning className="h-4 w-4 text-amber-600" />
              <p className="text-sm font-semibold text-slate-900 dark:text-white">Indications Review</p>
            </div>
            <Textarea
              value={indications}
              onChange={(event) => setIndications(event.target.value)}
              placeholder="Add verified indications from official source or pharmacist review."
              className="min-h-32 border-amber-200 bg-white dark:border-amber-900/40 dark:bg-slate-950"
            />
          </div>

          <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-900/60">
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
                Review status
              </label>
              <select
                value={status}
                onChange={(event) => setStatus(event.target.value as ContentReviewEditorProps["reviewStatus"])}
                className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                {statusOptions.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
                Reviewer notes
              </label>
              <Textarea
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Pharmacist note, source limitation, or follow-up action."
                className="min-h-24 bg-white dark:bg-slate-950"
              />
            </div>

            <div className="flex justify-end">
              <Button
                type="button"
                size="sm"
                disabled={isPending}
                onClick={() => {
                  startTransition(async () => {
                    const response = await fetch(`/api/admin/imports/content-review/${props.productId}`, {
                      method: "PATCH",
                      headers: {
                        "Content-Type": "application/json",
                      },
                      body: JSON.stringify({
                        status,
                        indications,
                        notes,
                      }),
                    });

                    if (!response.ok) {
                      toast.error("Unable to save review update.");
                      return;
                    }

                    toast.success("Review updated.");
                    router.refresh();
                  });
                }}
              >
                {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                <span className={isPending ? "ml-1" : ""}>Save review</span>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
