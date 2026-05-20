import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { canAccessAdmin } from "@/lib/rbac";

export default auth((req) => {
  const { nextUrl, auth: session } = req;
  const pathname = nextUrl.pathname;

  if (pathname.startsWith("/admin")) {
    if (!session?.user) {
      return NextResponse.redirect(new URL("/login", nextUrl));
    }

    if (!canAccessAdmin(session.user.role)) {
      return NextResponse.redirect(new URL("/", nextUrl));
    }
  }

  if (pathname.startsWith("/account") && !session?.user) {
    return NextResponse.redirect(new URL("/login", nextUrl));
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/admin/:path*", "/account/:path*"],
};
