import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { canAccessPath, getDefaultAuthorizedPath, getRouteAccessPolicy } from "@/lib/rbac";

export default auth((request) => {
  const pathname = request.nextUrl.pathname;
  const policy = getRouteAccessPolicy(pathname);

  if (!policy) {
    return NextResponse.next();
  }

  if (!request.auth?.user) {
    const signInUrl = new URL("/sign-in", request.nextUrl.origin);
    signInUrl.searchParams.set("callbackUrl", `${pathname}${request.nextUrl.search}`);
    return NextResponse.redirect(signInUrl);
  }

  if (!canAccessPath(request.auth.user, pathname)) {
    const fallbackPath = getDefaultAuthorizedPath(request.auth.user);
    const redirectPath = fallbackPath === pathname ? "/sign-in" : fallbackPath;
    return NextResponse.redirect(new URL(redirectPath, request.nextUrl.origin));
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/clients/:path*",
    "/contractors/:path*",
    "/work-orders/:path*",
    "/bids/:path*",
    "/qc/:path*",
    "/accounting/:path*",
    "/notifications/:path*",
    "/audit-logs/:path*",
    "/settings/:path*",
    "/portal/:path*"
  ]
};
