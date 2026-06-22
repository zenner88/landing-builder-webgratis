import { NextResponse, type NextRequest } from "next/server";
import { Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";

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

  const page = await prisma.page.update({
    where: { id },
    data,
    select: { id: true, slug: true, title: true, published: true, updatedAt: true },
  });
  return NextResponse.json(page);
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  await prisma.page.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
