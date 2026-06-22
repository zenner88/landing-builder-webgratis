import { NextResponse, type NextRequest } from "next/server";
import { getCurrentSession } from "@/backend/utils/auth";
import { createPage, getPages, getTemplates } from "@/backend/modules/pages/pages.service";

const SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$/;

export async function GET(request: NextRequest) {
  const session = await getCurrentSession();
  const { searchParams } = new URL(request.url);

  if (searchParams.get("type") === "template") {
    const templates = await getTemplates();
    return NextResponse.json(templates);
  }

  const userId = session?.superadmin ? undefined : session?.userId;
  const pages = await getPages(userId);
  return NextResponse.json(pages);
}

export async function POST(request: NextRequest) {
  const session = await getCurrentSession();
  const body = (await request.json().catch(() => null)) as
    | {
        title?: string;
        slug?: string;
        html?: string;
        isTemplate?: boolean;
        description?: string;
        thumbnail?: string;
      }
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

  const result = await createPage(
    title,
    slug,
    session?.userId,
    body?.html,
    body?.isTemplate,
    body?.description,
    body?.thumbnail
  );

  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json(result.data, { status: result.status });
}
