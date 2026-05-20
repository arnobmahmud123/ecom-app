import Link from "next/link";

import { requirePermission } from "@/auth/access";
import { DataTable } from "@/components/shared/data-table";
import { FilterBar } from "@/components/shared/filter-bar";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { listContractorsForView } from "@/server/contractors";

export default async function ContractorsPage() {
  await requirePermission("contractors.view");
  const contractors = await listContractorsForView();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Contractor Management"
        description="National vendor roster with profile, service categories, compliance health, rating, and assignment readiness."
      />

      <FilterBar
        sections={[
          { label: "Readiness", options: ["Dispatch ready", "Compliance warning", "Capacity review", "Preferred vendors"] },
          { label: "Management", options: ["Coverage mapping", "Service approval", "Compliance files", "Performance rating"] }
        ]}
      />

      <DataTable
        rows={contractors}
        mobileTitle={(row) => row.companyName}
        columns={[
          {
            key: "name",
            label: "Contractor",
            render: (row) => (
              <div>
                <Link href={`/contractors/${row.id}`} className="font-medium hover:underline">
                  {row.companyName}
                </Link>
                <p className="text-xs text-muted-foreground">{row.contactName}</p>
              </div>
            )
          },
          {
            key: "status",
            label: "Status",
            render: (row) => (
              <div className="space-y-2">
                <StatusBadge value={row.status} />
                <StatusBadge value={row.dispatchReady ? "ACTIVE" : "ON_HOLD"} />
              </div>
            )
          },
          {
            key: "coverage",
            label: "Coverage",
            render: (row) => (
              <div>
                <p>{row.coverageAreas.map((item) => item.stateCode).join(", ")}</p>
                <p className="text-xs text-muted-foreground">{row.coverageAreas.length} area(s)</p>
              </div>
            )
          },
          {
            key: "services",
            label: "Services",
            render: (row) => (
              <div className="space-y-1">
                {row.serviceCategories.slice(0, 3).map((item) => (
                  <p key={`${row.id}-${item.serviceType}`} className="text-xs text-muted-foreground">
                    {item.serviceType.replaceAll("_", " ")}
                  </p>
                ))}
              </div>
            )
          },
          {
            key: "compliance",
            label: "Compliance",
            render: (row) => (
              <div>
                <StatusBadge
                  value={
                    row.complianceSummary.health === "ready"
                      ? "ACTIVE"
                      : row.complianceSummary.health === "warning"
                        ? "QC_REVIEW"
                        : "REVISION_REQUIRED"
                  }
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  {row.complianceSummary.valid} valid • {row.complianceSummary.expiring} expiring •{" "}
                  {row.complianceSummary.expired + row.complianceSummary.missing} blocked
                </p>
              </div>
            )
          },
          {
            key: "rating",
            label: "Rating / Score",
            render: (row) => (
              <div>
                <p>{row.ratingAverage.toFixed(1)} / 5</p>
                <p className="text-xs text-muted-foreground">
                  Score {row.score} • {row.ratingCount} reviews
                </p>
              </div>
            )
          },
          {
            key: "assignments",
            label: "Capacity",
            render: (row) => (
              <div>
                <p>
                  {row.activeAssignments} / {row.maxActiveAssignments}
                </p>
                <p className="text-xs text-muted-foreground">{row.averageTurnaroundHours ?? "N/A"}h turnaround</p>
              </div>
            )
          }
        ]}
      />
    </div>
  );
}
