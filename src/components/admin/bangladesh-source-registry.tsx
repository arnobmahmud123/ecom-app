import Link from "next/link";
import { ExternalLink } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  bangladeshCoverageStatusLabels,
  bangladeshSourceKindLabels,
} from "@/lib/import/bangladesh-sources";
import type { BangladeshSourceRegistrySummary } from "@/server/bangladesh-source-registry";

type BangladeshSourceRegistryProps = {
  sources: BangladeshSourceRegistrySummary[];
};

export function BangladeshSourceRegistry({ sources }: BangladeshSourceRegistryProps) {
  return (
    <Card>
      <CardHeader className="space-y-2">
        <CardTitle className="text-base">Verified Bangladesh Source Registry</CardTitle>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Official manufacturers, medicine directories, and e-pharmacy sources are tracked separately so the import pipeline can stay review-first and source-aware.
        </p>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {sources.map((source) => (
            <div key={source.key} className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-950">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-950 dark:text-white">{source.label}</p>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{bangladeshSourceKindLabels[source.kind]}</p>
                </div>
                <Badge variant={source.importSource ? "secondary" : "outline"}>
                  {bangladeshCoverageStatusLabels[source.coverageStatus]}
                </Badge>
              </div>

              <p className="mt-3 text-sm leading-6 text-slate-700 dark:text-slate-300">{source.note}</p>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-slate-50 px-3 py-3 dark:bg-slate-900">
                  <p className="text-[11px] uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">Published</p>
                  <p className="mt-1 text-xl font-semibold text-slate-950 dark:text-white">{source.publishedCatalogCount}</p>
                </div>
                <div className="rounded-2xl bg-amber-50 px-3 py-3 dark:bg-amber-950/20">
                  <p className="text-[11px] uppercase tracking-[0.18em] text-amber-700 dark:text-amber-300">Pending</p>
                  <p className="mt-1 text-xl font-semibold text-slate-950 dark:text-white">{source.pendingStagingCount}</p>
                </div>
              </div>

              <div className="mt-4 space-y-1 text-xs text-slate-600 dark:text-slate-400">
                <p>Last job: {source.lastJobStatus ? `${source.lastJobStatus}` : "No job yet"}</p>
                <p>Last publish: {source.lastPublishedAt ? source.lastPublishedAt.toLocaleDateString("en-BD") : "Not published yet"}</p>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <Link
                  href={source.websiteUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-emerald-300 hover:text-emerald-700 dark:border-slate-700 dark:text-slate-300"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Source site
                </Link>
                {source.importSource ? (
                  <Link
                    href={`/admin/imports?source=${source.importSource}`}
                    className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800 hover:border-emerald-300 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-300"
                  >
                    Import view
                  </Link>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
