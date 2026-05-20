import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { SignInForm } from "@/features/auth/sign-in-form";
import { getDefaultAuthorizedPath } from "@/lib/rbac";

export default async function SignInPage() {
  const session = await auth();

  if (session?.user) {
    redirect(getDefaultAuthorizedPath(session.user));
  }

  return (
    <div className="grid min-h-screen place-items-center p-6">
      <div className="grid w-full max-w-6xl gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-[28px] border border-border/70 bg-white/50 p-8 shadow-[0_25px_80px_-50px_rgba(15,23,42,0.45)] backdrop-blur lg:p-12">
          <p className="text-xs uppercase tracking-[0.34em] text-muted-foreground">PreserveFlow</p>
          <h1 className="mt-4 max-w-xl text-5xl font-semibold tracking-tight">
            National property preservation operations, scoped for Phase 1.
          </h1>
          <p className="mt-6 max-w-2xl text-base text-muted-foreground">
            This scaffold includes Auth.js credentials login, modular App Router screens, Prisma schema,
            seeded demo users, role-based dashboards, contractor workflows, QC, accounting, and audit visibility.
          </p>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            <Feature title="Importer to payout" description="Intake, processing, assignment, contractor submission, QC, and accounting coverage." />
            <Feature title="Multi-role RBAC" description="Owner, leadership, operations, client-facing MCS, and contractor-specific access." />
            <Feature title="Client-specific logic" description="Business-rule scaffolding for SLA, photos, bid thresholds, and QC checklists." />
          </div>
        </div>

        <div className="flex items-center justify-center">
          <SignInForm />
        </div>
      </div>
    </div>
  );
}

function Feature({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-2xl border border-border/80 bg-card/90 p-5">
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mt-2 text-sm text-muted-foreground">{description}</p>
    </div>
  );
}
