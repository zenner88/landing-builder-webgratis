import { NextResponse, type NextRequest } from "next/server";
import { updatePage, deletePage, getPageById } from "@/backend/modules/pages/pages.service";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const page = await getPageById(id);

  if (!page) {
    return NextResponse.json({ error: "Page not found" }, { status: 404 });
  }

  return NextResponse.json(page);
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as {
    html?: string;
    published?: boolean;
    title?: string;
    isTemplate?: boolean;
    description?: string;
    thumbnail?: string;
  } | null;

  if (!body) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const result = await updatePage(
    id,
    body.title,
    body.html,
    body.published,
    body.isTemplate,
    body.description,
    body.thumbnail
  );
  return NextResponse.json(result.data);
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  await deletePage(id);
  return NextResponse.json({ ok: true });
}
