import type { ReactNode } from "react";
import Link from "next/link";

import { SidebarNav } from "@/components/layout/sidebar-nav";
import { UserMenu } from "@/components/layout/user-menu";
import { Badge } from "@/components/ui/badge";
import { isDemoModeEnabled } from "@/lib/env";
import type { AppRole, PermissionCode } from "@/lib/rbac";

export function AppShell({
  children,
  user
}: {
  children: ReactNode;
  user: {
    name?: string | null;
    email?: string | null;
    roles: AppRole[];
    permissions: PermissionCode[];
  };
}) {
  return (
    <div className="min-h-screen bg-transparent">
      <div className="mx-auto grid min-h-screen max-w-[1600px] grid-cols-1 gap-6 p-4 md:grid-cols-[280px_minmax(0,1fr)] md:p-6">
        <aside className="rounded-[28px] border border-border/70 bg-white/70 p-5 shadow-[0_25px_80px_-50px_rgba(15,23,42,0.45)] backdrop-blur">
          <div className="space-y-6">
            <div className="space-y-3">
              <Link href="/dashboard" className="block">
                <p className="text-xs uppercase tracking-[0.32em] text-muted-foreground">PreserveFlow</p>
                <h1 className="mt-2 text-2xl font-semibold tracking-tight">Work Order OS</h1>
              </Link>
              <div className="flex flex-wrap gap-2">
                {user.roles.map((role) => (
                  <Badge key={role} variant="info">
                    {role.replaceAll("_", " ")}
                  </Badge>
                ))}
                {isDemoModeEnabled() ? <Badge variant="warning">Demo Mode</Badge> : null}
              </div>
            </div>

            <SidebarNav permissions={user.permissions} roles={user.roles} />

            <UserMenu name={user.name ?? "Unknown User"} email={user.email ?? "No email"} />
          </div>
        </aside>

        <main className="space-y-6 rounded-[28px] border border-border/70 bg-white/45 p-4 shadow-[0_25px_80px_-50px_rgba(15,23,42,0.45)] backdrop-blur md:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
