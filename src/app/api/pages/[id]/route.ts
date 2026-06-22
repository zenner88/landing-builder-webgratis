import { NextResponse, type NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { updatePage, deletePage } from "@/backend/modules/pages/pages.service";
import { findPageById } from "@/backend/modules/pages/pages.repository";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const page = await findPageById(id);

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
  const body = (await request.json().catch(() => null)) as
    | { html?: string; published?: boolean; title?: string }
    | null;

  if (!body) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const data: Prisma.PageUpdateInput = {};
  if (typeof body.html === "string") data.html = body.html;
  if (typeof body.published === "boolean") data.published = body.published;
  if (typeof body.title === "string" && body.title.trim().length > 0) {
    data.title = body.title.trim();
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  }

  const result = await updatePage(id, data);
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
