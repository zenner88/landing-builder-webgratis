import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";
import { SESSION_COOKIE_NAME, verifySessionToken, loadActorPermissions } from "@/backend/utils/auth";
import { isModuleVisible, toActor, MODULES, type ModuleId } from "@/backend/utils/permissions";
import { db } from "@/backend/utils/kysely";

const ROUTE_MODULE_MAP: ReadonlyArray<{ prefix: string; moduleId: ModuleId; superadminOnly?: boolean }> = [
  { prefix: "/admin/pages", moduleId: MODULES.PAGES },
  { prefix: "/admin/media", moduleId: MODULES.MEDIA },
  { prefix: "/admin/templates", moduleId: MODULES.TEMPLATES },
  { prefix: "/admin/users", moduleId: MODULES.USERS, superadminOnly: true },
  { prefix: "/admin/groups", moduleId: MODULES.GROUPS, superadminOnly: true },
  { prefix: "/api/pages", moduleId: MODULES.PAGES },
  { prefix: "/api/assets", moduleId: MODULES.MEDIA },
  { prefix: "/api/users", moduleId: MODULES.USERS, superadminOnly: true },
  { prefix: "/api/groups", moduleId: MODULES.GROUPS, superadminOnly: true },
];

const PUBLIC_API_PREFIXES = ["/api/auth", "/api/builder", "/api/pages/public"];
const PUBLIC_PAGE_PREFIXES = ["/p/"];

function matchRoute(pathname: string) {
  if (pathname === "/admin/login") return null;
  for (const route of ROUTE_MODULE_MAP) {
    if (pathname.startsWith(route.prefix)) return route;
  }
  return null;
}

async function getUserIdFromToken(token: string): Promise<number | null> {
  const secret = process.env.JWT_SECRET;
  if (!secret) return null;
  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secret));
    const sessionId = payload.sessionId;
    if (typeof sessionId !== "number") return null;
    const session = await db
      .selectFrom("Session")
      .select(["userId", "validUntil"])
      .where("id", "=", sessionId)
      .executeTakeFirst();
    if (!session || session.validUntil < new Date()) return null;
    return session.userId;
  } catch {
    return null;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (PUBLIC_PAGE_PREFIXES.some((p) => pathname.startsWith(p))) {
    return NextResponse.next();
  }
  if (PUBLIC_API_PREFIXES.some((p) => pathname.startsWith(p))) {
    return NextResponse.next();
  }

  const matched = matchRoute(pathname);
  if (!matched) return NextResponse.next();

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token || !(await verifySessionToken(token))) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const loginUrl = new URL("/admin/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  const userId = await getUserIdFromToken(token);
  if (userId === null) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const loginUrl = new URL("/admin/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  const user = await db
    .selectFrom("User")
    .select("superadmin")
    .where("id", "=", userId)
    .executeTakeFirst();
  if (!user) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const loginUrl = new URL("/admin/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (matched.superadminOnly && !user.superadmin) {
    return pathname.startsWith("/api/")
      ? NextResponse.json({ error: "Forbidden" }, { status: 403 })
      : NextResponse.redirect(new URL("/admin", request.url));
  }

  if (!matched.superadminOnly) {
    const permissions = await loadActorPermissions(userId);
    const actor = toActor({ userId, superadmin: user.superadmin }, permissions);
    if (!isModuleVisible(actor, matched.moduleId)) {
      return pathname.startsWith("/api/")
        ? NextResponse.json({ error: "Forbidden" }, { status: 403 })
        : NextResponse.redirect(new URL("/admin", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin",
    "/admin/:path*",
    "/p/:path*",
    "/api/pages",
    "/api/pages/:path*",
    "/api/assets",
    "/api/assets/:path*",
    "/api/users",
    "/api/users/:path*",
    "/api/groups",
    "/api/groups/:path*",
  ],
  runtime: "nodejs",
};
