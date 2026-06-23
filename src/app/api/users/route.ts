import { NextResponse, type NextRequest } from "next/server";
import { getCurrentSession } from "@/backend/utils/auth";
import { getUsers, createUser } from "@/backend/modules/users/users.service";
import { toActor } from "@/backend/utils/permissions";

export async function GET() {
  const session = await getCurrentSession();
  const actor = toActor(session);
  if (!actor) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!actor.superadmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const users = await getUsers();
  return NextResponse.json(users);
}

export async function POST(request: NextRequest) {
  const session = await getCurrentSession();
  const actor = toActor(session);
  if (!actor) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!actor.superadmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = (await request.json().catch(() => null)) as {
    displayName?: string;
    email?: string;
    password?: string;
    groupId?: string | null;
  } | null;

  if (!body) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const result = await createUser({
    displayName: body.displayName ?? "",
    email: body.email ?? "",
    password: body.password ?? "",
    groupId: body.groupId ?? null,
  });

  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json(result.data, { status: result.status });
}
