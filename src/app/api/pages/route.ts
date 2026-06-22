import { NextResponse, type NextRequest } from "next/server";
import { createPage } from "@/backend/modules/pages/pages.service";
import { findManyPages } from "@/backend/modules/pages/pages.repository";

const SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$/;

export async function GET() {
  const pages = await findManyPages();
  return NextResponse.json(pages);
}

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as
    | { title?: string; slug?: string }
    | null;

  const title = body?.title?.trim() ?? "";
  const slug = (body?.slug ?? "").toLowerCase().trim();

  if (!title) {
    return NextResponse.json({ error: "Title wajib diisi" }, { status: 400 });
  }
  if (title.length > 200) {
    return NextResponse.json({ error: "Title terlalu panjang" }, { status: 400 });
  }
  if (!SLUG_PATTERN.test(slug)) {
    return NextResponse.json(
      { error: "Slug tidak valid (huruf kecil, angka, strip)" },
      { status: 400 }
    );
  }

  const result = await createPage(title, slug);

  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json(result.data, { status: result.status });
}
