import type { ReactNode } from "react";
import { notFound } from "next/navigation";

import { requirePermission } from "@/auth/access";
import { DataTable } from "@/components/shared/data-table";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ContractorComplianceDocumentForm } from "@/features/contractors/contractor-compliance-document-form";
import { ContractorCoverageAreaForm } from "@/features/contractors/contractor-coverage-area-form";
import { ContractorProfileForm } from "@/features/contractors/contractor-profile-form";
import { ContractorServiceCategoryForm } from "@/features/contractors/contractor-service-category-form";
import { getContractorDetailForView } from "@/server/contractors";

export default async function ContractorDetailPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requirePermission("contractors.view");
  const { id } = await params;
  const contractor = await getContractorDetailForView(id);

  if (!contractor) {
    notFound();
  }

  const canManage = session.user.permissions.includes("contractors.manage");

  return (
    <div className="space-y-6">
      <PageHeader
        title={contractor.companyName}
        description="Contractor profile, approved services, compliance package, performance rating, and active assignment capacity."
        actions={
          <>
            <StatusBadge value={contractor.status} />
            <StatusBadge value={contractor.dispatchReady ? "ACTIVE" : "ON_HOLD"} />
          </>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <Card>
          <CardHeader>
            <CardTitle>Assignment readiness</CardTitle>
            <CardDescription>Operational summary used for assignment eligibility and dispatch review.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Row label="Primary contact" value={contractor.contactName} />
            <Row label="Email" value={contractor.email} />
            <Row label="Phone" value={contractor.phone ?? "N/A"} />
            <Row label="Coverage" value={contractor.coverageAreas.map((area) => area.stateCode).join(", ")} />
            <Row label="Capacity" value={`${contractor.activeAssignments}/${contractor.maxActiveAssignments}`} />
            <Row label="Rush dispatch" value={contractor.acceptsRushOrders ? "Yes" : "No"} />
            <Row label="Occupied property" value={contractor.acceptsOccupiedProperties ? "Yes" : "No"} />
            <div className="rounded-2xl border border-border/70 bg-white/70 p-4">
              <p className="text-sm font-medium">Readiness findings</p>
              <div className="mt-3 space-y-2 text-sm text-muted-foreground">
                {contractor.dispatchReadinessReasons.length === 0 ? (
                  <p>No operational blockers detected.</p>
                ) : (
                  contractor.dispatchReadinessReasons.map((reason) => (
                    <p key={reason.code}>
                      {reason.severity.toUpperCase()}: {reason.message}
                    </p>
                  ))
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Performance rating</CardTitle>
            <CardDescription>Quality, timeliness, and callback metrics used to rank assignments.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            <Metric label="Vendor rating" value={`${contractor.ratingAverage.toFixed(1)} / 5`} />
            <Metric label="Review count" value={`${contractor.ratingCount}`} />
            <Metric label="Internal score" value={`${contractor.score}/100`} />
            <Metric label="On-time rate" value={`${contractor.onTimeRate}%`} />
            <Metric label="QC pass rate" value={`${contractor.qcPassRate}%`} />
            <Metric label="Callback rate" value={`${contractor.callbackRate}%`} />
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="coverage">Coverage</TabsTrigger>
          <TabsTrigger value="services">Services</TabsTrigger>
          <TabsTrigger value="compliance">Compliance</TabsTrigger>
          <TabsTrigger value="assignments">Assignments</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Profile</CardTitle>
              <CardDescription>Editable contractor profile and rating controls for operations leadership.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {canManage ? (
                <ContractorProfileForm
                  contractorId={contractor.id}
                  defaultValues={{
                    companyName: contractor.companyName,
                    contactName: contractor.contactName,
                    email: contractor.email,
                    phone: contractor.phone ?? "",
                    status: contractor.status as "PENDING_ONBOARDING" | "ACTIVE" | "SUSPENDED" | "INACTIVE",
                    city: contractor.city ?? "",
                    stateCode: contractor.stateCode ?? "",
                    postalCode: contractor.postalCode ?? "",
                    score: contractor.score,
                    ratingAverage: contractor.ratingAverage,
                    ratingCount: contractor.ratingCount,
                    onTimeRate: contractor.onTimeRate,
                    qcPassRate: contractor.qcPassRate,
                    callbackRate: contractor.callbackRate,
                    averageTurnaroundHours: contractor.averageTurnaroundHours ?? undefined,
                    maxActiveAssignments: contractor.maxActiveAssignments,
                    acceptsRushOrders: contractor.acceptsRushOrders,
                    acceptsOccupiedProperties: contractor.acceptsOccupiedProperties,
                    isPreferred: contractor.isPreferred
                  }}
                />
              ) : (
                <div className="space-y-3">
                  <Row label="Company" value={contractor.companyName} />
                  <Row label="Primary contact" value={contractor.contactName} />
                  <Row label="Email" value={contractor.email} />
                  <Row label="Status" value={<StatusBadge value={contractor.status} />} />
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="coverage" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Coverage areas</CardTitle>
              <CardDescription>State, county, and postal routing areas used for assignment eligibility.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {canManage ? <ContractorCoverageAreaForm contractorId={contractor.id} /> : null}
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {contractor.coverageAreas.map((area, index) => (
                  <div key={`${contractor.id}-coverage-${index}`} className="rounded-2xl border border-border/70 bg-white/70 p-4">
                    <p className="font-medium">{area.stateCode}</p>
                    <p className="mt-2 text-sm text-muted-foreground">{area.county ?? "State-wide coverage"}</p>
                    <p className="mt-1 text-xs uppercase tracking-[0.16em] text-muted-foreground">
                      {area.postalCode ?? "All postal codes"}
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="services" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Service categories</CardTitle>
              <CardDescription>Approved service lines and proficiency used in assignment matching.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {canManage ? <ContractorServiceCategoryForm contractorId={contractor.id} /> : null}
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {contractor.serviceCategories.map((service) => (
                  <div key={`${contractor.id}-${service.serviceType}`} className="rounded-2xl border border-border/70 bg-white/70 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-medium">{service.serviceType.replaceAll("_", " ")}</p>
                      {service.isPrimary ? <StatusBadge value="APPROVED" /> : null}
                    </div>
                    <p className="mt-2 text-sm text-muted-foreground">Proficiency {service.proficiency}/100</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="compliance" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Compliance documents</CardTitle>
              <CardDescription>Required onboarding and insurance documents that gate assignment eligibility.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {canManage ? <ContractorComplianceDocumentForm contractorId={contractor.id} /> : null}
              {contractor.complianceDocuments.map((document) => (
                <div key={document.id} className="rounded-2xl border border-border/70 bg-white/70 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-medium">{document.type.replaceAll("_", " ")}</p>
                      <p className="mt-1 text-sm text-muted-foreground">{document.fileName}</p>
                    </div>
                    <StatusBadge value={document.status} />
                  </div>
                  <div className="mt-3 flex flex-wrap gap-4 text-xs uppercase tracking-[0.16em] text-muted-foreground">
                    <span>{document.expiresAt ? `Expires ${document.expiresAt.slice(0, 10)}` : "No expiry recorded"}</span>
                    <span>{document.verifiedAt ? `Verified ${document.verifiedAt.slice(0, 10)}` : "Not yet verified"}</span>
                  </div>
                  {document.notes ? <p className="mt-3 text-sm text-muted-foreground">{document.notes}</p> : null}
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="assignments" className="space-y-6">
          <DataTable
            rows={contractor.workOrders}
            mobileTitle={(row) => row.orderNumber}
            columns={[
              {
                key: "order",
                label: "Order",
                render: (row) => (
                  <div>
                    <p className="font-medium">{row.orderNumber}</p>
                    <p className="text-xs text-muted-foreground">{row.clientName}</p>
                  </div>
                )
              },
              {
                key: "service",
                label: "Service",
                render: (row) => <span>{row.serviceType.replaceAll("_", " ")}</span>
              },
              {
                key: "priority",
                label: "Priority",
                render: (row) => <StatusBadge value={row.priority} />
              },
              {
                key: "status",
                label: "Status",
                render: (row) => <StatusBadge value={row.status} />
              },
              {
                key: "market",
                label: "Market",
                render: (row) => (
                  <span>
                    {row.city}, {row.stateCode}
                  </span>
                )
              }
            ]}
          />
        </TabsContent>
      </Tabs>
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

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border/70 bg-white/70 p-4">
      <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">{label}</p>
      <p className="mt-2 text-xl font-semibold">{value}</p>
    </div>
  );
}
