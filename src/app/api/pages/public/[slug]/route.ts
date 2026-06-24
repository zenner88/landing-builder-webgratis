import { NextResponse, type NextRequest } from "next/server";
import { getPublicPage } from "@/backend/modules/pages/pages.service";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const page = await getPublicPage(slug, request.headers.get("host"));

  if (!page) {
    return NextResponse.json({ error: "Page not found" }, { status: 404 });
  }

  return NextResponse.json({
    html: page.html,
    css: page.css,
    title: page.title,
    metaPixelId: page.metaPixelId,
  });
}
