import type { DefaultSession } from "next-auth";

import type { AppRole, PermissionCode } from "@/lib/rbac";

declare module "next-auth" {
  interface Session {
    user: DefaultSession["user"] & {
      id: string;
      roles: AppRole[];
      permissions: PermissionCode[];
      contractorId?: string | null;
    };
  }

  interface User {
    roles: AppRole[];
    permissions: PermissionCode[];
    contractorId?: string | null;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    roles: AppRole[];
    permissions: PermissionCode[];
    contractorId?: string | null;
  }
}
