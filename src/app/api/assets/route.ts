import { NextResponse } from "next/server";
import { listAssets, uploadAssets, deleteAsset } from "@/backend/modules/assets/assets.service";

function parsePositiveInt(value: string | null): number | undefined {
  if (!value) return undefined;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) return undefined;
  return Math.floor(parsed);
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const assets = await listAssets({
    page: parsePositiveInt(searchParams.get("page")),
    pageSize: parsePositiveInt(searchParams.get("pageSize")),
    search: searchParams.get("search") ?? undefined,
  });

  return NextResponse.json(assets);
}

export async function POST(request: Request) {
  const formData = await request.formData();
  const assets = await uploadAssets(formData);

  if (!assets) {
    return NextResponse.json({ error: "No files uploaded" }, { status: 400 });
  }

  if (!assets.length) {
    return NextResponse.json(
      { error: "Only image uploads are supported" },
      { status: 400 }
    );
  }

  return NextResponse.json({ data: assets });
}

export async function DELETE(request: Request) {
  const { key } = await request.json();
  if (!key || typeof key !== "string") {
    return NextResponse.json({ error: "Missing or invalid key" }, { status: 400 });
  }

  await deleteAsset(key);
  return NextResponse.json({ status: "ok" });
}
