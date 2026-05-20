import Image from "next/image";

import { reviewImageCandidateAction } from "@/actions/image-review";
import { PageTitle } from "@/components/admin/page-title";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { prisma } from "@/lib/prisma";

export default async function AdminImageReviewPage() {
  const candidates = await prisma.imageCandidate.findMany({
    where: {
      status: "PENDING",
    },
    include: {
      product: true,
    },
    orderBy: {
      createdAt: "asc",
    },
    take: 60,
  });

  return (
    <div className="space-y-4">
      <PageTitle
        title="Image Approval Workflow"
        subtitle="Review external image URLs and approve only licensed or manufacturer-provided assets."
      />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {candidates.map((candidate) => (
          <Card key={candidate.id}>
            <CardHeader>
              <CardTitle className="text-base">{candidate.product?.name ?? "Unassigned product"}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="relative h-44 overflow-hidden rounded-lg border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900">
                <Image
                  src={candidate.sourceUrl}
                  alt="Candidate"
                  fill
                  unoptimized
                  className="object-cover"
                  sizes="(max-width: 768px) 100vw, 33vw"
                />
              </div>
              <p className="text-xs text-slate-500">License: {candidate.licenseType}</p>
              <Input readOnly value={candidate.sourceUrl} className="text-xs" />
              <div className="flex gap-2">
                <form
                  action={async () => {
                    "use server";
                    await reviewImageCandidateAction({
                      candidateId: candidate.id,
                      status: "APPROVED",
                      productId: candidate.productId,
                      makePrimary: true,
                    });
                  }}
                >
                  <Button type="submit" size="sm">
                    Approve
                  </Button>
                </form>
                <form
                  action={async () => {
                    "use server";
                    await reviewImageCandidateAction({
                      candidateId: candidate.id,
                      status: "REJECTED",
                      productId: candidate.productId,
                      makePrimary: false,
                    });
                  }}
                >
                  <Button type="submit" size="sm" variant="danger">
                    Reject
                  </Button>
                </form>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
