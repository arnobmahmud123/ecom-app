import { requirePermission } from "@/auth/access";
import { DataTable } from "@/components/shared/data-table";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { QcReviewForm } from "@/features/qc/qc-review-form";
import { listQcQueue } from "@/server/app-data";

export default async function QcPage() {
  await requirePermission("qc.review");
  const queue = listQcQueue();

  return (
    <div className="space-y-6">
      <PageHeader
        title="QC Review"
        description="Processor and QC queue for contractor submissions before client-ready packaging."
      />

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <DataTable
          rows={queue}
          mobileTitle={(row) => row.orderNumber}
          columns={[
            {
              key: "order",
              label: "Order",
              render: (row) => <span className="font-medium">{row.orderNumber}</span>
            },
            {
              key: "reviewer",
              label: "Reviewer",
              render: (row) => <span>{row.reviewerName}</span>
            },
            {
              key: "status",
              label: "Status",
              render: (row) => <StatusBadge value={row.status} />
            },
            {
              key: "score",
              label: "Score",
              render: (row) => <span>{row.score ?? "N/A"}</span>
            }
          ]}
        />
        <QcReviewForm />
      </div>
    </div>
  );
}
