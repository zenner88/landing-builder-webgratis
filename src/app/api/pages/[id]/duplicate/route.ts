import { NextResponse, type NextRequest } from "next/server";
import { getCurrentSession } from "@/backend/utils/auth";
import { getPageById, createPage } from "@/backend/modules/pages/pages.service";
import { toActor } from "@/backend/utils/permissions";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();
  const { id } = await context.params;
  const actor = toActor(session, session?.permissions ?? []);

  const original = await getPageById(Number(id), actor);
  if (!original) {
    return NextResponse.json({ error: "Page not found" }, { status: 404 });
  }

  try {
    let newSlug = `${original.slug}-copy`;
    let counter = 1;
    while (true) {
      const result = await createPage(
        {
          title: `Copy of ${original.title}`,
          slug: newSlug,
          userId: session?.userId,
          domainId: original.domainId,
          html: original.html,
          metaPixelId: original.metaPixelId,
        },
        actor
      );
      if ("data" in result) {
        return NextResponse.json(result.data, { status: 201 });
      }
      if (result.status !== 409) {
        return NextResponse.json({ error: result.error }, { status: result.status });
      }
      counter++;
      newSlug = `${original.slug}-copy-${counter}`;
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal menduplikasi page";
    if (message.startsWith("PERMISSION_DENIED")) {
      return NextResponse.json({ error: "Tidak punya akses untuk aksi ini" }, { status: 403 });
    }
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
