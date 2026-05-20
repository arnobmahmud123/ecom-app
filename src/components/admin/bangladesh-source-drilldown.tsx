import Link from "next/link";
import { format } from "date-fns";
import { Download, ExternalLink, FileSpreadsheet, FileText, History, PackageSearch } from "lucide-react";

import { BangladeshSourceActions } from "@/components/admin/bangladesh-source-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatBDT } from "@/lib/currency";
import type { getBangladeshSourceDrilldown } from "@/server/queries";

type BangladeshSourceDrilldownProps = {
  data: Awaited<ReturnType<typeof getBangladeshSourceDrilldown>>;
};

function formatReviewStatus(status: "NONE" | "PENDING" | "REVIEWED") {
  if (status === "NONE") return "Clear";
  if (status === "PENDING") return "Pending";
  return "Reviewed";
}

export function BangladeshSourceDrilldown({ data }: BangladeshSourceDrilldownProps) {
  return (
    <section className="space-y-6">
      <Card className="overflow-hidden border-cyan-200 dark:border-cyan-900/40">
        <CardHeader className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <PackageSearch className="h-5 w-5 text-cyan-700 dark:text-cyan-300" />
              <CardTitle>{data.label} Drill-Down</CardTitle>
            </div>
            <CardDescription>
              Source-specific catalog table, recent staging history, and import job trail for {data.label}.
            </CardDescription>
          </div>

          <div className="space-y-3">
            <BangladeshSourceActions source={data.source} label={data.label} />
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="outline" size="sm">
                <a href={`/api/admin/imports/export?source=${data.source}&type=products&format=csv`}>
                  <FileText className="mr-2 h-4 w-4" />
                  Products CSV
                </a>
              </Button>
              <Button asChild variant="outline" size="sm">
                <a href={`/api/admin/imports/export?source=${data.source}&type=products&format=xlsx`}>
                  <FileSpreadsheet className="mr-2 h-4 w-4" />
                  Products XLSX
                </a>
              </Button>
              <Button asChild variant="outline" size="sm">
                <a href={`/api/admin/imports/export?source=${data.source}&type=staging&format=csv`}>
                  <Download className="mr-2 h-4 w-4" />
                  Staging CSV
                </a>
              </Button>
              <Button asChild variant="outline" size="sm">
                <a href={`/api/admin/imports/export?source=${data.source}&type=staging&format=xlsx`}>
                  <FileSpreadsheet className="mr-2 h-4 w-4" />
                  Staging XLSX
                </a>
              </Button>
              <Button asChild variant="outline" size="sm">
                <a href={`/api/admin/imports/export?source=${data.source}&type=jobs&format=csv`}>
                  <Download className="mr-2 h-4 w-4" />
                  Jobs CSV
                </a>
              </Button>
              <Button asChild variant="outline" size="sm">
                <a href={`/api/admin/imports/export?source=${data.source}&type=jobs&format=xlsx`}>
                  <FileSpreadsheet className="mr-2 h-4 w-4" />
                  Jobs XLSX
                </a>
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-4">
          <div className="rounded-2xl bg-slate-50 px-4 py-3 dark:bg-slate-900">
            <p className="text-xs uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">Catalog</p>
            <p className="mt-1 text-2xl font-semibold text-slate-950 dark:text-white">{data.health.totalProducts}</p>
          </div>
          <div className="rounded-2xl bg-slate-50 px-4 py-3 dark:bg-slate-900">
            <p className="text-xs uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">Sellable</p>
            <p className="mt-1 text-2xl font-semibold text-slate-950 dark:text-white">{data.health.sellableProducts}</p>
          </div>
          <div className="rounded-2xl bg-amber-50 px-4 py-3 dark:bg-amber-950/20">
            <p className="text-xs uppercase tracking-[0.18em] text-amber-700 dark:text-amber-300">Pending review</p>
            <p className="mt-1 text-2xl font-semibold text-slate-950 dark:text-white">{data.health.pendingReviews}</p>
          </div>
          <div className="rounded-2xl bg-rose-50 px-4 py-3 dark:bg-rose-950/20">
            <p className="text-xs uppercase tracking-[0.18em] text-rose-700 dark:text-rose-300">Staging issues</p>
            <p className="mt-1 text-2xl font-semibold text-slate-950 dark:text-white">{data.health.stagingFailures}</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Catalog Snapshot</CardTitle>
          <CardDescription>Latest synced products from the {data.label} import feed.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Stock</TableHead>
                <TableHead>Review</TableHead>
                <TableHead>Synced</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.products.map((product) => (
                <TableRow key={product.id}>
                  <TableCell className="min-w-[260px]">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link href={`/products/${product.slug}`} className="font-medium text-slate-950 hover:text-cyan-700 dark:text-white">
                          {product.name}
                        </Link>
                        {!product.isActive ? <Badge variant="warning">Inactive</Badge> : null}
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        {product.genericName}
                        {product.strength ? ` • ${product.strength}` : ""}
                        {product.dosageForm ? ` • ${product.dosageForm}` : ""}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{product.companyName}</p>
                    </div>
                  </TableCell>
                  <TableCell>{product.categoryName}</TableCell>
                  <TableCell>
                    <div className="text-sm">
                      <p className="font-medium text-slate-950 dark:text-white">{formatBDT(product.salePrice)}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">MRP {formatBDT(product.mrp)}</p>
                    </div>
                  </TableCell>
                  <TableCell>{product.stock}</TableCell>
                  <TableCell>
                    <Badge variant={product.contentReviewStatus === "PENDING" ? "warning" : product.contentReviewStatus === "REVIEWED" ? "secondary" : "outline"}>
                      {formatReviewStatus(product.contentReviewStatus)}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1 text-sm">
                      <p>{format(product.lastSyncedAt, "dd MMM yyyy")}</p>
                      {product.sourceUrl ? (
                        <a
                          href={product.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-cyan-700 hover:text-cyan-800 dark:text-cyan-300"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          Source
                        </a>
                      ) : null}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-amber-700 dark:text-amber-300" />
              <CardTitle className="text-base">Staging History</CardTitle>
            </div>
            <CardDescription>Recent staging outcomes for {data.label}, including reviewed and imported rows.</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Brand</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Notes</TableHead>
                  <TableHead>Created</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.stagingHistory.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="min-w-[230px]">
                      <div className="space-y-1">
                        <p className="font-medium text-slate-950 dark:text-white">{row.brandName ?? "-"}</p>
                        <p className="text-xs text-slate-600 dark:text-slate-400">{row.genericName ?? row.companyName ?? "-"}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={row.status === "REJECTED" || row.status === "DUPLICATE" ? "warning" : row.status === "IMPORTED" ? "secondary" : "outline"}>
                        {row.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="max-w-[280px] text-sm text-slate-600 dark:text-slate-300">
                      <div className="space-y-1">
                        <p className="truncate">{row.reviewNotes ?? "No review note"}</p>
                        <a
                          href={row.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-cyan-700 hover:text-cyan-800 dark:text-cyan-300"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          Source page
                        </a>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1 text-sm">
                        <p>{format(row.createdAt, "dd MMM yyyy")}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {row.reviewedAt ? `Reviewed ${format(row.reviewedAt, "dd MMM yyyy")}` : "Awaiting review"}
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Job History</CardTitle>
            <CardDescription>Most recent import runs and processing totals for {data.label}.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.jobHistory.map((job) => (
              <div key={job.id} className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant={job.errors > 0 ? "warning" : "secondary"}>{job.status}</Badge>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{format(job.createdAt, "dd MMM yyyy, HH:mm")}</p>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">Processed</p>
                    <p className="font-semibold text-slate-950 dark:text-white">
                      {job.processed}/{job.totalRecords}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">Imported</p>
                    <p className="font-semibold text-slate-950 dark:text-white">{job.imported}</p>
                  </div>
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">Updated</p>
                    <p className="font-semibold text-slate-950 dark:text-white">{job.updated}</p>
                  </div>
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">Errors</p>
                    <p className="font-semibold text-slate-950 dark:text-white">{job.errors}</p>
                  </div>
                </div>
                {job.errorSummary ? (
                  <p className="mt-3 text-sm text-amber-700 dark:text-amber-300">{job.errorSummary}</p>
                ) : null}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
