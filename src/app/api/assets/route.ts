import { NextResponse } from "next/server";
import { listAssets, uploadAssets } from "@/backend/modules/assets/assets.service";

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
