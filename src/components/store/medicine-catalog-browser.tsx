import Link from "next/link";
import { Database, ExternalLink, Search } from "lucide-react";

import { ProductCard } from "@/components/store/product-card";
import { SectionHeading } from "@/components/store/section-heading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { AppPagination } from "@/components/ui/pagination";
import { isBangladeshSourceRegistryKey } from "@/lib/import/bangladesh-sources";
import { getBangladeshSourceRegistrySummary } from "@/server/bangladesh-source-registry";
import { getStorefrontLanguage } from "@/server/storefront-language";
import { searchStorefrontMedicines } from "@/server/storefront-catalog";

type MedicineCatalogBrowserProps = {
  title: string;
  subtitle: string;
  basePath: string;
  query?: string;
  source?: string;
  page?: number;
};

function makeHref(basePath: string, query: string, source?: string, page = 1) {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (source) params.set("source", source);
  if (page > 1) params.set("page", String(page));
  const suffix = params.toString();
  return suffix ? `${basePath}?${suffix}` : basePath;
}

export async function MedicineCatalogBrowser({
  title,
  subtitle,
  basePath,
  query = "",
  source,
  page = 1,
}: MedicineCatalogBrowserProps) {
  const [sourceRegistry, language] = await Promise.all([getBangladeshSourceRegistrySummary(), getStorefrontLanguage()]);
  const selectedSource = isBangladeshSourceRegistryKey(source)
    ? sourceRegistry.find((item) => item.key === source) ?? null
    : null;

  const canQuery = !selectedSource || Boolean(selectedSource.importSource);
  const result = canQuery
    ? await searchStorefrontMedicines({
        q: query,
        source: selectedSource?.importSource,
        page,
        pageSize: 24,
        bangladeshOnly: true,
      })
    : {
        legacy: { page: 1, pageSize: 24, total: 0, totalPages: 1, products: [] },
        catalog: { page: 1, pageSize: 24, total: 0, totalPages: 1, products: [] },
      };

  const importedSources = sourceRegistry.filter((item) => item.importSource && item.publishedCatalogCount > 0);

  return (
    <div className="space-y-6">
      <SectionHeading title={title} subtitle={subtitle} />

      <Card className="border-slate-200/80 dark:border-slate-800">
        <CardContent className="space-y-4 p-4">
          <form action={basePath} className="grid gap-3 lg:grid-cols-[1.5fr_260px_auto]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                name="q"
                defaultValue={query}
                placeholder="Search Bangladesh medicines by brand, generic, strength, form, or company"
                className="pl-10"
              />
            </div>
            <select
              name="source"
              defaultValue={selectedSource?.key ?? ""}
              className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="">All Bangladesh sources</option>
              {sourceRegistry.map((item) => (
                <option key={item.key} value={item.key}>
                  {item.label}
                </option>
              ))}
            </select>
            <Button type="submit">Browse catalog</Button>
          </form>

          <div className="flex flex-wrap gap-2">
            <Link
              href={makeHref(basePath, query)}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium ${
                !selectedSource
                  ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300"
                  : "border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-300"
              }`}
            >
              All Bangladesh
            </Link>
            {sourceRegistry.map((item) => (
              <Link
                key={item.key}
                href={makeHref(basePath, query, item.key)}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium ${
                  selectedSource?.key === item.key
                    ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300"
                    : "border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-300"
                }`}
              >
                {item.label} {item.publishedCatalogCount ? `(${item.publishedCatalogCount})` : ""}
              </Link>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="rounded-3xl border border-slate-200 bg-white/90 p-4 dark:border-slate-800 dark:bg-slate-950/90">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-950 dark:text-white">
              <Database className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              Bangladesh catalog visibility
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {selectedSource
                ? `${selectedSource.label} is tracked as ${selectedSource.kind.toLowerCase().replaceAll("_", " ")}.`
                : "This view is restricted to Bangladesh directory and manufacturer-backed catalog records."}
            </p>
          </div>
          {selectedSource ? (
            <div className="flex flex-wrap gap-2">
              <Badge variant={selectedSource.importSource ? "secondary" : "outline"}>
                {selectedSource.coverageStatus.replaceAll("_", " ")}
              </Badge>
              <Link
                href={selectedSource.websiteUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-emerald-300 hover:text-emerald-700 dark:border-slate-700 dark:text-slate-300"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open source
              </Link>
            </div>
          ) : (
            <Badge variant="secondary">{importedSources.length} live import sources</Badge>
          )}
        </div>
      </div>

      {selectedSource && !selectedSource.importSource ? (
        <Card className="border-amber-200 bg-amber-50 dark:border-amber-900/40 dark:bg-amber-950/20">
          <CardContent className="space-y-2 p-4 text-sm text-amber-900 dark:text-amber-200">
            <p className="font-semibold">{selectedSource.label} is verified, but not imported into the published catalog yet.</p>
            <p>{selectedSource.note}</p>
          </CardContent>
        </Card>
      ) : null}

      {result.legacy.products.length || result.catalog.products.length ? (
        <div className="space-y-8">
          {result.legacy.products.length ? (
            <section className="space-y-4">
              <SectionHeading
                title="Stocked Bangladesh Products"
                subtitle="Sellable items with live stock, pricing, and FEFO-aware inventory."
              />
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
                {result.legacy.products.map((product) => (
                  <ProductCard
                    key={product.id}
                    id={product.id}
                    slug={product.slug}
                    name={product.name}
                    strength={product.strength}
                    salePrice={product.salePrice.toString()}
                    mrp={product.mrp.toString()}
                    stock={product.stock}
                    genericName={product.generic.name}
                    prescriptionRequired={product.prescriptionRequired}
                    imageUrl={product.primaryImage}
                    language={language}
                  />
                ))}
              </div>
              <AppPagination
                page={result.legacy.page}
                totalPages={result.legacy.totalPages}
                hrefBuilder={(nextPage) => makeHref(basePath, query, selectedSource?.key, nextPage)}
              />
            </section>
          ) : null}

          {result.catalog.products.length ? (
            <section className="space-y-4">
              <SectionHeading
                title="Published Bangladesh Catalog"
                subtitle="Approved directory and official-manufacturer records surfaced through the phased import workflow."
              />
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
                {result.catalog.products.map((product) => (
                  <ProductCard
                    key={`${product.slug}-${product.id ?? "catalog"}`}
                    id={product.id}
                    slug={product.slug}
                    name={product.name}
                    strength={product.strength}
                    salePrice={product.salePrice}
                    mrp={product.mrp}
                    stock={product.stock}
                    genericName={product.genericName}
                    prescriptionRequired={product.prescriptionRequired}
                    imageUrl={product.imageUrl}
                    referenceOnly={product.referenceOnly}
                    language={language}
                  />
                ))}
              </div>
              <AppPagination
                page={result.catalog.page}
                totalPages={result.catalog.totalPages}
                hrefBuilder={(nextPage) => makeHref(basePath, query, selectedSource?.key, nextPage)}
              />
            </section>
          ) : null}
        </div>
      ) : (
        <EmptyState
          title="No Bangladesh medicines matched"
          description={
            selectedSource && !selectedSource.importSource
              ? `${selectedSource.label} is tracked, but automated catalog publication is not enabled yet.`
              : "Try a different source, brand, generic, dosage form, or manufacturer keyword."
          }
        />
      )}
    </div>
  );
}
