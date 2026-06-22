import { NextResponse, type NextRequest } from "next/server";
import { login, logout } from "@/backend/modules/auth/auth.service";

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as
    | { password?: string; next?: string }
    | null;

  const password = body?.password ?? "";
  const result = await login(password);

  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  const next = body?.next && body.next.startsWith("/") ? body.next : "/admin";
  const redirectTo = new URL(next, request.url);
  const response = NextResponse.redirect(redirectTo, { status: 303 });
  response.cookies.set(result.cookieName, result.token, result.cookieOptions);
  return response;
}

export async function DELETE() {
  const result = await logout();
  const response = NextResponse.json({ ok: true });
  response.cookies.set(result.cookieName, "", result.cookieOptions);
  return response;
}
