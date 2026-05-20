import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { hasAccess, type AccessRequirement, type PermissionCode } from "@/lib/rbac";

export async function requireApiAccess(requirement: AccessRequirement) {
  const session = await auth();

  if (!session?.user) {
    return {
      error: NextResponse.json({ message: "Unauthorized" }, { status: 401 })
    };
  }

  if (!hasAccess(session.user, requirement)) {
    return {
      error: NextResponse.json({ message: "Forbidden" }, { status: 403 })
    };
  }

  return { session };
}

export async function requireApiPermission(permission: PermissionCode) {
  return requireApiAccess({ allPermissions: [permission] });
}
