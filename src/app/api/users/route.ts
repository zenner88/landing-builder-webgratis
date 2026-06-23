import { NextResponse, type NextRequest } from "next/server";
import { getCurrentSession } from "@/backend/utils/auth";
import { getUsers, createUser } from "@/backend/modules/users/users.service";
import { assertModuleActionPermission, MODULES, toActor } from "@/backend/utils/permissions";

export async function GET() {
  const session = await getCurrentSession();
  const actor = toActor(session, session?.permissions ?? []);
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    assertModuleActionPermission(actor, MODULES.USERS, "view");
    const users = await getUsers();
    return NextResponse.json(users);
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
}

export async function POST(request: NextRequest) {
  const session = await getCurrentSession();
  const actor = toActor(session, session?.permissions ?? []);
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    assertModuleActionPermission(actor, MODULES.USERS, "create");
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = (await request.json().catch(() => null)) as {
    displayName?: string;
    email?: string;
    password?: string;
    groupId?: number | null;
    domainIds?: number[];
  } | null;

  if (!body) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const result = await createUser({
    displayName: body.displayName ?? "",
    email: body.email ?? "",
    password: body.password ?? "",
    groupId: body.groupId ?? null,
    domainIds: body.domainIds ?? [],
  });

  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json(result.data, { status: result.status });
}
