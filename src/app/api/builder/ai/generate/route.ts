import { NextResponse } from "next/server";
import { generateSection } from "@/backend/utils/gemini";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { prompt?: unknown } | null;
  const prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";

  if (!prompt) {
    return NextResponse.json({ error: "Prompt is required" }, { status: 400 });
  }

  try {
    const html = await generateSection(prompt);
    return NextResponse.json({ html });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to generate section";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
