import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/backend/utils/auth";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Public paths: landing page renderer, login page, destack assets & data api
  const isLoginPage = pathname === "/admin/login";
  const isAuthApi = pathname.startsWith("/api/auth");
  const isDestackApi = pathname.startsWith("/api/builder");
  const isPublicLanding = pathname.startsWith("/p/");

  if (isLoginPage || isAuthApi || isDestackApi || isPublicLanding) {
    return NextResponse.next();
  }

  // Everything under /admin requires a valid session
  if (pathname.startsWith("/admin")) {
    const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    if (!token || !(await verifySessionToken(token))) {
      const loginUrl = new URL("/admin/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/p/:path*"],
  runtime: "nodejs",
};
