import { NextResponse, type NextRequest } from "next/server";
import { getCurrentSession } from "@/backend/utils/auth";
import { toActor } from "@/backend/utils/permissions";
import { deleteDomain, updateDomain } from "@/backend/modules/domains/domains.service";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();
  const actor = toActor(session, session?.permissions ?? []);
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const domainId = Number(id);
  if (!Number.isInteger(domainId) || domainId <= 0) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }

  const body = (await request.json().catch(() => null)) as { host?: string } | null;
  if (!body) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  try {
    const result = await updateDomain(domainId, body.host ?? "", actor);
    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json(result.data);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Forbidden";
    if (message.startsWith("PERMISSION_DENIED")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return NextResponse.json({ error: "Gagal memperbarui domain" }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();
  const actor = toActor(session, session?.permissions ?? []);
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const domainId = Number(id);
  if (!Number.isInteger(domainId) || domainId <= 0) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }

  try {
    const result = await deleteDomain(domainId, actor);
    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Forbidden";
    if (message.startsWith("PERMISSION_DENIED")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return NextResponse.json({ error: "Gagal menghapus domain" }, { status: 500 });
  }
}
