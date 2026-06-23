import { NextResponse } from "next/server";
import { generateChatResponse } from "@/backend/utils/gemini";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as {
      messages?: Array<{ role: "user" | "model"; content: string }>;
      selectedHtml?: string;
      canvasHtml?: string;
      model?: string;
    } | null;

    const messages = body?.messages;
    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json(
        { error: "Invalid or empty messages history" },
        { status: 400 }
      );
    }

    // Filter and sanitize messages to prevent empty items
    const sanitizedMessages = messages
      .filter((msg) => msg && typeof msg.content === "string")
      .map((msg) => ({
        role: msg.role === "user" ? ("user" as const) : ("model" as const),
        content: msg.content.trim(),
      }));

    if (sanitizedMessages.length === 0) {
      return NextResponse.json(
        { error: "Messages history must contain at least one valid message" },
        { status: 400 }
      );
    }

    const context = {
      selectedHtml: typeof body?.selectedHtml === "string" ? body.selectedHtml : undefined,
      canvasHtml: typeof body?.canvasHtml === "string" ? body.canvasHtml : undefined,
    };

    const modelName = typeof body?.model === "string" ? body.model : undefined;

    const response = await generateChatResponse(sanitizedMessages, context, modelName);

    return NextResponse.json(response);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to generate chat response";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
