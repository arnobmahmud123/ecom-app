import type { ReactNode } from "react";
import Link from "next/link";

import { requirePermission, requireSession } from "@/auth/access";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { signOut } from "@/auth";

export default async function ContractorPortalLayout({
  children
}: {
  children: ReactNode;
}) {
  await requirePermission("portal.access");
  const session = await requireSession();

  async function handleSignOut() {
    "use server";

    await signOut({ redirectTo: "/sign-in" });
  }

  return (
    <div className="min-h-screen p-4 md:p-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="flex flex-col gap-4 rounded-[28px] border border-border/70 bg-white/60 p-6 backdrop-blur md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.32em] text-muted-foreground">Contractor portal</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight">Field execution workspace</h1>
            <div className="mt-3 flex flex-wrap gap-2">
              {session.user.roles.map((role) => (
                <Badge key={role} variant="info">
                  {role.replaceAll("_", " ")}
                </Badge>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button asChild variant="outline">
              <Link href="/portal">Dashboard</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/portal/work-orders">Work orders</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/portal/photos">Photos</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/portal/profile">Profile</Link>
            </Button>
            <form action={handleSignOut}>
              <Button type="submit">Sign out</Button>
            </form>
          </div>
        </header>
        {children}
      </div>
    </div>
  );
}
