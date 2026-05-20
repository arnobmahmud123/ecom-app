import Link from "next/link";
import { format } from "date-fns";
import { ArrowRight, CheckCircle2, TriangleAlert } from "lucide-react";

import { BangladeshSourceDrilldown } from "@/components/admin/bangladesh-source-drilldown";
import { BangladeshSourceRegistry } from "@/components/admin/bangladesh-source-registry";
import { ContentReviewEditor } from "@/components/admin/content-review-editor";
import { PageTitle } from "@/components/admin/page-title";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  allBangladeshSources,
  bangladeshSourceLabels,
  focusedBangladeshSources,
  type BangladeshImportSource,
} from "@/lib/import/bangladesh-sources";
import { prisma } from "@/lib/prisma";
import { getBangladeshSourceRegistrySummary } from "@/server/bangladesh-source-registry";
import { getBangladeshSourceDrilldown, getBangladeshSourceHealth } from "@/server/queries";

const reviewStatuses = ["PENDING", "REVIEWED", "NONE"] as const;

function isFocusedBangladeshSource(source?: BangladeshImportSource): source is (typeof focusedBangladeshSources)[number] {
  return Boolean(source && focusedBangladeshSources.includes(source as (typeof focusedBangladeshSources)[number]));
}

type AdminImportsPageProps = {
  searchParams?: Promise<{
    q?: string;
    source?: string;
    company?: string;
    status?: string;
  }>;
};

export default async function AdminImportsPage({ searchParams }: AdminImportsPageProps) {
  const params = searchParams ? await searchParams : {};
  const query = params.q?.trim() ?? "";
  const companyQuery = params.company?.trim() ?? "";
  const sourceFilter = allBangladeshSources.includes((params.source ?? "") as BangladeshImportSource)
    ? (params.source as BangladeshImportSource)
    : undefined;
  const statusFilter = reviewStatuses.includes((params.status ?? "") as (typeof reviewStatuses)[number])
    ? (params.status as (typeof reviewStatuses)[number])
    : "PENDING";
  const focusedSourceFilter = isFocusedBangladeshSource(sourceFilter) ? sourceFilter : undefined;

  const sourceWhere = sourceFilter ? [sourceFilter] : allBangladeshSources;

  const [jobs, stagingQueue, catalogCount, pendingCount, reviewedCount, sellableCount, pendingBreakdown, reviewQueue] =
    await prisma.$transaction([
    prisma.importJob.findMany({
      where: sourceFilter
        ? {
            source: sourceFilter,
          }
        : undefined,
      orderBy: {
        createdAt: "desc",
      },
      take: 20,
    }),
    prisma.importStagingRecord.findMany({
      where: {
        status: {
          in: ["PENDING_REVIEW", "DUPLICATE"],
        },
        ...(sourceFilter
          ? {
              source: sourceFilter,
            }
          : {}),
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 20,
    }),
    prisma.product.count({
      where: {
        sourceSyncs: {
          some: {
            source: {
              in: [...allBangladeshSources],
            },
          },
        },
      },
    }),
    prisma.product.count({
      where: {
        contentReviewStatus: "PENDING",
        sourceSyncs: {
          some: {
            source: {
              in: [...allBangladeshSources],
            },
          },
        },
      },
    }),
    prisma.product.count({
      where: {
        contentReviewStatus: "REVIEWED",
        sourceSyncs: {
          some: {
            source: {
              in: [...allBangladeshSources],
            },
          },
        },
      },
    }),
    prisma.product.count({
      where: {
        salePrice: {
          gt: 0,
        },
        batches: {
          some: {
            quantity: {
              gt: 0,
            },
          },
        },
        sourceSyncs: {
          some: {
            source: {
              in: [...allBangladeshSources],
            },
          },
        },
      },
    }),
    prisma.productSourceSync.groupBy({
      by: ["source"],
      orderBy: {
        source: "asc",
      },
      where: {
        source: {
          in: [...allBangladeshSources],
        },
        product: {
          contentReviewStatus: "PENDING",
        },
      },
      _count: {
        source: true,
      },
    }),
    prisma.product.findMany({
      where: {
        contentReviewStatus: statusFilter,
        sourceSyncs: {
          some: {
            source: {
              in: [...sourceWhere],
            },
          },
        },
        ...(companyQuery
          ? {
              company: {
                name: {
                  contains: companyQuery,
                  mode: "insensitive",
                },
              },
            }
          : {}),
        ...(query
          ? {
              OR: [
                {
                  name: {
                    contains: query,
                    mode: "insensitive",
                  },
                },
                {
                  generic: {
                    name: {
                      contains: query,
                      mode: "insensitive",
                    },
                  },
                },
                {
                  company: {
                    name: {
                      contains: query,
                      mode: "insensitive",
                    },
                  },
                },
              ],
            }
          : {}),
      },
      orderBy: [{ contentReviewQueuedAt: "asc" }, { updatedAt: "desc" }],
      take: 24,
      include: {
        generic: {
          select: {
            name: true,
          },
        },
        company: {
          select: {
            name: true,
          },
        },
        productImages: {
          select: {
            url: true,
          },
          orderBy: [{ isPrimary: "desc" }, { createdAt: "desc" }],
          take: 1,
        },
        sourceSyncs: {
          where: {
            source: {
              in: [...sourceWhere],
            },
          },
          orderBy: {
            updatedAt: "desc",
          },
          take: 2,
        },
      },
    }),
  ]);
  const focusedSourceHealth = await getBangladeshSourceHealth(focusedBangladeshSources);
  const sourceDrilldown = focusedSourceFilter ? await getBangladeshSourceDrilldown(focusedSourceFilter) : null;
  const sourceRegistry = await getBangladeshSourceRegistrySummary();
  const normalizedPendingBreakdown = pendingBreakdown.map((item) => ({
    source: item.source as BangladeshImportSource,
    count:
      typeof item._count === "object" && item._count && "source" in item._count
        ? (item._count.source ?? 0)
        : 0,
  }));

  return (
    <div className="space-y-6">
      <PageTitle
        title="Import Queue"
        subtitle="Safe source ingestion, staging review, and a targeted pharmacist-content queue for Bangladesh medicines still missing verified indications."
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Bangladesh Catalog", value: catalogCount, tone: "default" as const },
          { label: "Pending Indication Reviews", value: pendingCount, tone: "warning" as const },
          { label: "Reviewed Items", value: reviewedCount, tone: "secondary" as const },
          { label: "Sellable Imported SKUs", value: sellableCount, tone: "default" as const },
        ].map((item) => (
          <Card key={item.label}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-600 dark:text-slate-300">{item.label}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-end justify-between">
                <p className="text-3xl font-semibold text-slate-950 dark:text-white">{item.value}</p>
                <Badge variant={item.tone}>{item.label.includes("Pending") ? "Needs review" : "Live"}</Badge>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <BangladeshSourceRegistry sources={sourceRegistry} />

      <div className="grid gap-4 xl:grid-cols-3">
        {focusedSourceHealth.map((item) => {
          const isActive = sourceFilter === item.source;
          const needsAttention = item.pendingReviews > 0 || item.stagingFailures > 0;

          return (
            <Card
              key={item.source}
              className={isActive ? "border-emerald-300 shadow-[0_0_0_1px_rgba(16,185,129,0.2)] dark:border-emerald-700" : undefined}
            >
              <CardHeader className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <CardTitle className="text-base">{item.label}</CardTitle>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                      {item.lastJobStatus
                        ? `${item.lastJobStatus} • ${format(item.lastJobAt ?? new Date(), "dd MMM yyyy, HH:mm")}`
                        : "No import job yet"}
                    </p>
                  </div>
                  <Badge variant={needsAttention ? "warning" : "secondary"}>
                    {needsAttention ? "Needs attention" : "Healthy"}
                  </Badge>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-slate-50 px-3 py-3 dark:bg-slate-900">
                    <p className="text-xs uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">Catalog</p>
                    <p className="mt-1 text-2xl font-semibold text-slate-950 dark:text-white">{item.totalProducts}</p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 px-3 py-3 dark:bg-slate-900">
                    <p className="text-xs uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">Sellable</p>
                    <p className="mt-1 text-2xl font-semibold text-slate-950 dark:text-white">{item.sellableProducts}</p>
                  </div>
                  <div className="rounded-2xl bg-amber-50 px-3 py-3 dark:bg-amber-950/20">
                    <p className="text-xs uppercase tracking-[0.18em] text-amber-700 dark:text-amber-300">Pending review</p>
                    <p className="mt-1 text-2xl font-semibold text-slate-950 dark:text-white">{item.pendingReviews}</p>
                  </div>
                  <div className="rounded-2xl bg-rose-50 px-3 py-3 dark:bg-rose-950/20">
                    <p className="text-xs uppercase tracking-[0.18em] text-rose-700 dark:text-rose-300">Staging issues</p>
                    <p className="mt-1 text-2xl font-semibold text-slate-950 dark:text-white">{item.stagingFailures}</p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                <Link
                  href={`/admin/imports?source=${item.source}`}
                  className="inline-flex items-center gap-2 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-emerald-300 hover:text-emerald-700 dark:border-slate-700 dark:text-slate-300"
                >
                  {isActive ? <CheckCircle2 className="h-3.5 w-3.5" /> : <ArrowRight className="h-3.5 w-3.5" />}
                  Source view
                </Link>
                <Link
                  href={`/admin/imports?source=${item.source}&status=PENDING`}
                  className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800 hover:border-amber-300 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-300"
                >
                  <TriangleAlert className="h-3.5 w-3.5" />
                  Review queue
                </Link>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Run Import Job</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-slate-700 dark:text-slate-300">
          <p>
            Bangladesh manufacturer sync: <code>npm run import:bangladesh:bulk -- --sources=renata,beximco,aci</code>
          </p>
          <p>
            Refresh missing-indication queue: <code>npm run review:queue:indications</code>
          </p>
          <p>
            Activate sellable price and stock: <code>npm run activate:bangladesh -- --sources=renata,beximco,aci</code>
          </p>
          <p>
            Full post-import pipeline: <code>npm run import:bangladesh:post -- --sources=renata,beximco,aci</code>
          </p>
          <Input disabled value="Official-source imports stay rate-limited and keep source URL + last sync per product." />
        </CardContent>
      </Card>

      {sourceDrilldown ? <BangladeshSourceDrilldown data={sourceDrilldown} /> : null}

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <CardTitle className="text-base">Missing Indications Review Queue</CardTitle>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Focused queue for Bangladesh-source products that still need verified indications before the catalog is fully trusted.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {normalizedPendingBreakdown
                .sort((left, right) => right.count - left.count)
                .map((item) => (
                  <Link
                    key={item.source}
                    href={`/admin/imports?status=PENDING&source=${item.source}`}
                    className="rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-700 hover:border-emerald-300 hover:text-emerald-700 dark:border-slate-700 dark:text-slate-300"
                  >
                    {bangladeshSourceLabels[item.source] ?? item.source} {item.count}
                  </Link>
                ))}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <form className="grid gap-3 lg:grid-cols-[1.2fr_1fr_180px_180px_auto]">
            <Input name="q" placeholder="Search brand or generic" defaultValue={query} />
            <Input name="company" placeholder="Filter company" defaultValue={companyQuery} />
            <select
              name="source"
              defaultValue={sourceFilter ?? ""}
              className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="">All sources</option>
              {allBangladeshSources.map((source) => (
                <option key={source} value={source}>
                  {bangladeshSourceLabels[source]}
                </option>
              ))}
            </select>
            <select
              name="status"
              defaultValue={statusFilter}
              className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              {reviewStatuses.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
            <Button type="submit">Filter</Button>
          </form>

          <div className="space-y-4">
            {reviewQueue.length ? (
              reviewQueue.map((product) => {
                const latestSource = product.sourceSyncs[0];
                return (
                  <ContentReviewEditor
                    key={product.id}
                    productId={product.id}
                    productName={product.name}
                    slug={product.slug}
                    companyName={product.company.name}
                    genericName={product.generic.name}
                    strength={product.strength}
                    dosageForm={product.dosageForm}
                    source={latestSource?.source ?? "UNKNOWN"}
                    sourceUrl={latestSource?.sourceUrl ?? product.sourceUrl}
                    primaryImage={product.productImages[0]?.url ?? null}
                    existingIndications={product.indications}
                    reviewStatus={product.contentReviewStatus}
                    reviewNotes={product.contentReviewNotes}
                  />
                );
              })
            ) : (
              <div className="rounded-3xl border border-dashed border-slate-300 px-6 py-10 text-center text-sm text-slate-600 dark:border-slate-700 dark:text-slate-400">
                No products matched this content-review filter.
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent Jobs</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Created</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Processed</TableHead>
                <TableHead>Imported</TableHead>
                <TableHead>Errors</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {jobs.map((job) => (
                <TableRow key={job.id}>
                  <TableCell>{format(job.createdAt, "dd MMM yyyy HH:mm")}</TableCell>
                  <TableCell>{bangladeshSourceLabels[job.source as BangladeshImportSource] ?? job.source}</TableCell>
                  <TableCell>{job.status}</TableCell>
                  <TableCell>
                    {job.processed}/{job.totalRecords}
                  </TableCell>
                  <TableCell>{job.imported}</TableCell>
                  <TableCell>{job.errors}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Staging Failures</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Brand</TableHead>
                <TableHead>Generic</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Created</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {stagingQueue.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>{row.brandName ?? "-"}</TableCell>
                  <TableCell>{row.genericName ?? "-"}</TableCell>
                  <TableCell>{row.status}</TableCell>
                  <TableCell className="max-w-[280px] truncate">
                    {bangladeshSourceLabels[row.source as BangladeshImportSource] ?? row.source}
                  </TableCell>
                  <TableCell>{format(row.createdAt, "dd MMM yyyy HH:mm")}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
