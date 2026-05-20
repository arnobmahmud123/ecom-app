import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { getDefaultAuthorizedPath, hasAccess, type AccessRequirement, type AppRole, type PermissionCode } from "@/lib/rbac";

export async function requireSession() {
  const session = await auth();

  if (!session?.user) {
    redirect("/sign-in");
  }

  return session;
}

export async function requireAccess(requirement: AccessRequirement) {
  const session = await requireSession();

  if (!hasAccess(session.user, requirement)) {
    redirect(getDefaultAuthorizedPath(session.user));
  }

  return session;
}

export async function requireRole(role: AppRole) {
  return requireAccess({ anyRoles: [role] });
}

export async function requirePermission(permission: PermissionCode) {
  return requireAccess({ allPermissions: [permission] });
}
