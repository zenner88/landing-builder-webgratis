import { NextResponse, type NextRequest } from "next/server";
import { getCurrentSession } from "@/backend/utils/auth";
import { createPage, getPages, getTemplates } from "@/backend/modules/pages/pages.service";
import { toActor } from "@/backend/utils/permissions";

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
        domainId?: number | null;
        html?: string;
        metaPixelId?: string | null;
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

  const actor = toActor(session, session?.permissions ?? []);
  try {
    const result = await createPage(
      {
        title,
        slug,
        userId: session?.userId,
        domainId: body?.domainId ?? null,
        html: body?.html,
        metaPixelId: body?.metaPixelId,
        isTemplate: body?.isTemplate,
        description: body?.description,
        thumbnail: body?.thumbnail,
      },
      actor
    );

    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json(result.data, { status: result.status });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal membuat page";
    if (message.startsWith("PERMISSION_DENIED")) {
      return NextResponse.json({ error: "Tidak punya akses untuk aksi ini" }, { status: 403 });
    }
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
