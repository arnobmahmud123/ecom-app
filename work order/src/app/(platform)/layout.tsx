import type { ReactNode } from "react";

import { AppShell } from "@/components/layout/app-shell";
import { requireSession } from "@/auth/access";

export default async function PlatformLayout({
  children
}: {
  children: ReactNode;
}) {
  const session = await requireSession();

  return (
    <AppShell
      user={{
        name: session.user.name,
        email: session.user.email,
        roles: session.user.roles,
        permissions: session.user.permissions
      }}
    >
      {children}
    </AppShell>
  );
}
