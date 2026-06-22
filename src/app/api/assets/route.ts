import { NextResponse } from "next/server";
import { listAssets, uploadAssets, deleteAsset } from "@/backend/modules/assets/assets.service";

export async function GET() {
  const assets = await listAssets();
  return NextResponse.json({ data: assets });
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
