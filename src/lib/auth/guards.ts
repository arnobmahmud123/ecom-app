import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { canAccessAdmin } from "@/lib/rbac";

export async function requireAdmin() {
  const session = await auth();

  if (!session?.user || !canAccessAdmin(session.user.role)) {
    return {
      error: NextResponse.json({ message: "Unauthorized" }, { status: 401 }),
      user: null,
    } as const;
  }

  return {
    error: null,
    user: session.user,
  } as const;
}
