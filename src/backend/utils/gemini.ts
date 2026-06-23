import { GoogleGenerativeAI, SchemaType, type FunctionDeclarationSchema } from "@google/generative-ai";

const DEFAULT_MODEL = "gemini-3.1-flash-lite";

const SYSTEM_PROMPT = `You are a Tailwind CSS expert. Generate ONE landing page section based on the user's prompt.

Rules:
- Output ONLY raw HTML — no markdown, no backticks, no explanation
- Use Tailwind CSS classes (Tailwind v3)
- Responsive (mobile-first)
- Use placeholder images from https://picsum.photos/seed/{seed}/{width}/{height}
- Use gradient colors from indigo/violet/blue palette
- Must be a complete wrapping section (<section> or <div> with padding)
- Max 1 logical section, not a full page`;

function getModel() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY environment variable is not set");
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  return genAI.getGenerativeModel({
    model: process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL,
  });
}

function normalizeGeneratedHtml(value: string) {
  const trimmed = value.trim();
  const withoutCodeFence = trimmed
    .replace(/^```(?:html)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();

  if (!withoutCodeFence) {
    throw new Error("Gemini returned empty HTML");
  }

  return withoutCodeFence;
}

export async function generateSection(prompt: string): Promise<string> {
  const normalizedPrompt = prompt.trim();
  if (!normalizedPrompt) {
    throw new Error("Prompt is required");
  }

  const model = getModel();
  const result = await model.generateContent([
    { text: SYSTEM_PROMPT },
    { text: `User prompt: ${normalizedPrompt}` },
  ]);

  return normalizeGeneratedHtml(result.response.text());
}

export async function* generateSectionStream(prompt: string): AsyncGenerator<string> {
  const normalizedPrompt = prompt.trim();
  if (!normalizedPrompt) {
    throw new Error("Prompt is required");
  }

  const model = getModel();
  const result = await model.generateContentStream([
    { text: SYSTEM_PROMPT },
    { text: `User prompt: ${normalizedPrompt}` },
  ]);

  for await (const chunk of result.stream) {
    const text = chunk.text();
    if (text) {
      yield text;
    }
  }
}

export async function generateChatResponse(
  messages: Array<{ role: "user" | "model"; content: string }>,
  context: { selectedHtml?: string; canvasHtml?: string },
  modelName?: string
): Promise<{ text: string; toolCall?: { name: string; args: Record<string, unknown> } }> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY environment variable is not set");
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  
  // Resolve model name. Gemini Lite is default, Gemma is 'gemma-4-31b-it'.
  let activeModel = DEFAULT_MODEL;
  if (modelName === "gemma") {
    activeModel = "gemma-4-31b-it";
  } else if (modelName === "gemini-lite" || modelName === "gemini") {
    activeModel = "gemini-3.1-flash-lite";
  } else if (process.env.GEMINI_MODEL?.trim()) {
    activeModel = process.env.GEMINI_MODEL.trim();
  }

  const selectedHtml = context.selectedHtml?.trim();
  const canvasHtml = context.canvasHtml?.trim();

  const systemInstruction = `You are an expert web builder assistant. You are helping the user build and edit their landing page in a live GrapesJS editor.

Current Editor Canvas State:
- Selected element HTML (context): ${selectedHtml ? `\`\`\`html\n${selectedHtml}\n\`\`\`` : "None (no element selected)"}
- Entire Page/Canvas HTML: \`\`\`html\n${canvasHtml || "Empty Page"}\n\`\`\`

You have a tool to modify the landing page canvas:
1. replace_all_canvas(html: string): Replaces the entire page canvas HTML with the new updated HTML. You MUST always return the complete HTML of the ENTIRE page, including all existing sections, with the requested modifications applied (even if the user only asks to modify a small part of the page or a single section).

Rules for generating page HTML:
- Always return the COMPLETE HTML of the entire page.
- Do NOT output just the changed section or subset of HTML. You MUST reconstruct the whole page containing all sections.
- Preserve other sections of the page intact unless the user explicitly asks to delete, rearrange, or rewrite them.
- Output ONLY raw HTML. Do not put markdown code blocks, backticks, or comments in the html argument.
- Use Tailwind CSS classes (Tailwind v3 compatible).
- Responsive (mobile-first).
- Use placeholder images from https://picsum.photos/seed/{seed}/{width}/{height}.
- Use gradient colors from indigo/violet/blue palette.
- Output clean, valid, styled HTML only.

Always explain what changes you made in your text response.
If the user asks a general question or there's nothing to change, reply with text and do not call any tools.`;

  const tools = [
    {
      functionDeclarations: [
        {
          name: "replace_all_canvas",
          description: "Replace the entire landing page canvas HTML with the updated full-page HTML. You must return the complete HTML of the entire page.",
          parameters: {
            type: SchemaType.OBJECT,
            properties: {
              html: {
                type: SchemaType.STRING,
                description: "The complete raw HTML of the entire page (all sections combined), fully styled with Tailwind CSS."
              }
            },
            required: ["html"]
          } as unknown as FunctionDeclarationSchema
        }
      ]
    }
  ];

  const model = genAI.getGenerativeModel({
    model: activeModel,
    systemInstruction: systemInstruction,
    tools: tools,
  });

  const contents = messages.map((msg) => ({
    role: msg.role === "user" ? "user" : "model",
    parts: [{ text: msg.content }],
  }));

  const result = await model.generateContent({
    contents: contents,
  });

  const candidate = result.response.candidates?.[0];
  const parts = candidate?.content?.parts || [];
  
  let responseText = "";
  let toolCall: { name: string; args: Record<string, unknown> } | undefined = undefined;

  for (const part of parts) {
    if (part.text) {
      responseText += part.text;
    }
    if (part.functionCall) {
      toolCall = {
        name: part.functionCall.name,
        args: part.functionCall.args as Record<string, unknown>,
      };
    }
  }

  // Fallback to text if nothing is parsed
  if (!responseText && !toolCall) {
    responseText = result.response.text() || "No response received.";
  }

  return {
    text: responseText,
    toolCall,
  };
}

