import { NextResponse, type NextRequest } from "next/server";
import { getCurrentSession } from "@/backend/utils/auth";
import { getGroups, createGroup } from "@/backend/modules/groups/groups.service";
import { assertModuleActionPermission, MODULES, toActor } from "@/backend/utils/permissions";

export async function GET() {
  const session = await getCurrentSession();
  const actor = toActor(session, session?.permissions ?? []);
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    assertModuleActionPermission(actor, MODULES.GROUPS, "view");
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const groups = await getGroups();
  return NextResponse.json(groups);
}

export async function POST(request: NextRequest) {
  const session = await getCurrentSession();
  const actor = toActor(session, session?.permissions ?? []);
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    assertModuleActionPermission(actor, MODULES.GROUPS, "create");
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = (await request.json().catch(() => null)) as {
    key?: string;
    name?: string;
    description?: string;
    permissionIds?: number[];
  } | null;

  if (!body) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const result = await createGroup({
    key: body.key ?? "",
    name: body.name ?? "",
    description: body.description,
    permissionIds: body.permissionIds ?? [],
  });

  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json(result.data, { status: result.status });
}
