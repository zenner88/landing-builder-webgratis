import { NextResponse, type NextRequest } from "next/server";
import { Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";

const SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$/;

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

  try {
    const page = await prisma.page.create({
      data: { title, slug, html: "" },
      select: { id: true, slug: true, title: true },
    });
    return NextResponse.json(page, { status: 201 });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return NextResponse.json(
        { error: "Slug sudah dipakai, pilih slug lain" },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: "Gagal membuat page" }, { status: 500 });
  }
}
