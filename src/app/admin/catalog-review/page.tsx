import { CatalogReviewPanel, type CatalogReviewPanelProps } from "@/components/admin/catalog-review-panel";
import { PageTitle } from "@/components/admin/page-title";
import { getCatalogReviewDashboard } from "@/server/catalog-queries";

export const dynamic = "force-dynamic";

type CatalogReviewPageProps = {
  searchParams?: Promise<{
    q?: string;
    status?: string;
    source?: string;
    page?: string;
  }>;
};

export default async function CatalogReviewPage({ searchParams }: CatalogReviewPageProps) {
  const params = searchParams ? await searchParams : {};
  const dashboard = await getCatalogReviewDashboard({
    q: params.q,
    status: params.status,
    source: params.source,
    page: params.page ? Number(params.page) : 1,
    pageSize: 20,
  });

  return (
    <div className="space-y-6">
      <PageTitle
        title="Catalog Review"
        subtitle="Raw import, staging review, publish, and rollback workflow for medicine catalog ingestion."
      />
      <CatalogReviewPanel
        cards={dashboard.cards}
        jobs={dashboard.jobs as CatalogReviewPanelProps["jobs"]}
        rows={dashboard.rows as CatalogReviewPanelProps["rows"]}
      />
    </div>
  );
}
