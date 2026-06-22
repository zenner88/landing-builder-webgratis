import { NextResponse, type NextRequest } from "next/server";
import { getCurrentSession } from "@/backend/utils/auth";
import { getUsers, createUser } from "@/backend/modules/users/users.service";

export async function GET() {
  const session = await getCurrentSession();
  if (!session?.superadmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const users = await getUsers();
  return NextResponse.json(users);
}

export async function POST(request: NextRequest) {
  const session = await getCurrentSession();
  if (!session?.superadmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = (await request.json().catch(() => null)) as {
    displayName?: string;
    email?: string;
    password?: string;
  } | null;

  if (!body) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const result = await createUser({
    displayName: body.displayName ?? "",
    email: body.email ?? "",
    password: body.password ?? "",
  });

  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json(result.data, { status: result.status });
}
