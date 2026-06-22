import { NextResponse, type NextRequest } from "next/server";
import { createSessionToken, sessionCookieAttributes } from "@/lib/auth";

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as
    | { password?: string; next?: string }
    | null;

  const password = body?.password;
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminPassword) {
    return NextResponse.json(
      { error: "ADMIN_PASSWORD not configured" },
      { status: 500 }
    );
  }

  if (!password || password !== adminPassword) {
    return NextResponse.json({ error: "Invalid password" }, { status: 401 });
  }

  const token = await createSessionToken();
  const { name, options } = sessionCookieAttributes();

  const next = body?.next && body.next.startsWith("/") ? body.next : "/admin";
  const redirectTo = new URL(next, request.url);
  const response = NextResponse.redirect(redirectTo, { status: 303 });
  response.cookies.set(name, token, options);
  return response;
}

export async function DELETE() {
  const { name, options } = sessionCookieAttributes();
  const response = NextResponse.json({ ok: true });
  response.cookies.set(name, "", { ...options, maxAge: 0 });
  return response;
}
