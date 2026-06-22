import { NextResponse, type NextRequest } from "next/server";
import { getCurrentSession } from "@/backend/utils/auth";
import { getPageById, createPage } from "@/backend/modules/pages/pages.service";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();
  const { id } = await context.params;

  const original = await getPageById(id);
  if (!original) {
    return NextResponse.json({ error: "Page not found" }, { status: 404 });
  }

  let newSlug = `${original.slug}-copy`;
  let counter = 1;
  while (true) {
    const result = await createPage(
      `Copy of ${original.title}`,
      newSlug,
      session?.userId,
      original.html
    );
    if ("data" in result) {
      return NextResponse.json(result.data, { status: 201 });
    }
    counter++;
    newSlug = `${original.slug}-copy-${counter}`;
  }
}
