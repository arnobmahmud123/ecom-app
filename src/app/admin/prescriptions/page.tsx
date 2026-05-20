import { PageTitle } from "@/components/admin/page-title";
import { PrescriptionReviewTable, type PrescriptionReviewTableProps } from "@/components/admin/prescription-review-table";
import { getPrescriptionQueue } from "@/server/catalog-queries";

export const dynamic = "force-dynamic";

type PrescriptionsPageProps = {
  searchParams?: Promise<{
    status?: string;
    page?: string;
  }>;
};

export default async function PrescriptionsPage({ searchParams }: PrescriptionsPageProps) {
  const params = searchParams ? await searchParams : {};
  const queue = await getPrescriptionQueue({
    status: params.status,
    page: params.page ? Number(params.page) : 1,
    pageSize: 20,
  });

  return (
    <div className="space-y-6">
      <PageTitle
        title="Prescription Queue"
        subtitle="Review uploaded prescriptions before Rx checkout is released for order placement."
      />
      <PrescriptionReviewTable
        counts={queue.counts as PrescriptionReviewTableProps["counts"]}
        items={queue.items as PrescriptionReviewTableProps["items"]}
      />
    </div>
  );
}
