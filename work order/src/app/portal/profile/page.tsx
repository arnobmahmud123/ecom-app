import type { ReactNode } from "react";

import { requirePermission, requireSession } from "@/auth/access";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getContractorDetailForView } from "@/server/contractors";

export default async function ContractorPortalProfilePage() {
  await requirePermission("portal.profile.view");
  const session = await requireSession();
  const contractor = session.user.contractorId ? await getContractorDetailForView(session.user.contractorId) : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Contractor Profile"
        description="Responsive profile scaffold for coverage, compliance, and performance summary."
      />

      <Card>
        <CardHeader>
          <CardTitle>{contractor?.companyName ?? "No contractor profile linked"}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {contractor ? (
            <>
              <Row label="Primary contact" value={contractor.contactName} />
              <Row label="Status" value={<StatusBadge value={contractor.status} />} />
              <Row label="Coverage states" value={contractor.coverageAreas.map((area) => area.stateCode).join(", ")} />
              <Row label="Approved services" value={contractor.serviceCategories.map((item) => item.serviceType.replaceAll("_", " ")).join(", ")} />
              <Row label="Rating" value={`${contractor.ratingAverage.toFixed(1)} / 5`} />
              <Row label="Score" value={`${contractor.score}/100`} />
              <Row label="Compliance" value={<StatusBadge value={contractor.dispatchReady ? "ACTIVE" : "QC_REVIEW"} />} />
            </>
          ) : (
            <p className="text-sm text-muted-foreground">Seeded contractor user is not linked to a contractor profile.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-border/50 py-2 last:border-b-0">
      <p className="text-sm text-muted-foreground">{label}</p>
      <div className="text-right text-sm font-medium">{value}</div>
    </div>
  );
}
