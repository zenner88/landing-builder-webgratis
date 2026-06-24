import { NextResponse, type NextRequest } from "next/server";
import { getCurrentSession } from "@/backend/utils/auth";
import { updatePage, deletePage, getPageById } from "@/backend/modules/pages/pages.service";
import { toActor } from "@/backend/utils/permissions";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();
  const actor = toActor(session, session?.permissions ?? []);
  const { id } = await context.params;
  const page = await getPageById(Number(id), actor);

  if (!page) {
    return NextResponse.json({ error: "Page not found" }, { status: 404 });
  }

  return NextResponse.json(page);
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();
  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as {
    html?: string;
    metaPixelId?: string | null;
    published?: boolean;
    title?: string;
    isTemplate?: boolean;
    description?: string;
    thumbnail?: string;
    domainId?: number | null;
    slug?: string;
  } | null;

  if (!body) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const actor = toActor(session, session?.permissions ?? []);
  try {
    const result = await updatePage(Number(id), body, actor);
    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json(result.data);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal update page";
    if (message.startsWith("PERMISSION_DENIED")) {
      return NextResponse.json({ error: "Tidak punya akses untuk aksi ini" }, { status: 403 });
    }
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();
  const { id } = await context.params;
  const actor = toActor(session, session?.permissions ?? []);
  try {
    const result = await deletePage(Number(id), actor);
    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal menghapus page";
    if (message.startsWith("PERMISSION_DENIED")) {
      return NextResponse.json({ error: "Tidak punya akses untuk aksi ini" }, { status: 403 });
    }
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
