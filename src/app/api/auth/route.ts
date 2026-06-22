import { NextResponse, type NextRequest } from "next/server";
import { login } from "@/backend/modules/auth/auth.service";
import { getCurrentSession, destroySession, SESSION_COOKIE_NAME, sessionCookieAttributes } from "@/backend/utils/auth";
import { prisma } from "@/backend/utils/prisma";

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as
    | { email?: string; password?: string; next?: string }
    | null;

  const email = body?.email ?? "";
  const password = body?.password ?? "";
  const result = await login(email, password);

  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  const next = body?.next && body.next.startsWith("/") ? body.next : "/admin";
  const redirectTo = new URL(next, request.url);
  const response = NextResponse.redirect(redirectTo, { status: 303 });
  response.cookies.set(result.cookieName, result.token, result.cookieOptions);
  return response;
}

export async function DELETE(request: NextRequest) {
  const session = await getCurrentSession();
  if (session) {
    const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    if (token) {
      await destroySession(token);
    }
    await prisma.session.deleteMany({ where: { userId: session.userId } });
  }

  const { name, options } = sessionCookieAttributes();
  const response = NextResponse.json({ ok: true });
  response.cookies.set(name, "", { ...options, maxAge: 0 });
  return response;
}
