import { NextResponse, type NextRequest } from "next/server";
import { findPageBySlug } from "@/backend/modules/pages/pages.repository";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const page = await findPageBySlug(slug);

  if (!page) {
    return NextResponse.json({ error: "Page not found" }, { status: 404 });
  }

  return NextResponse.json({ html: page.html, title: page.title });
}
