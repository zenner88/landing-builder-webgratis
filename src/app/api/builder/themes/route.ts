import { NextResponse, type NextRequest } from "next/server";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

const THEMES_DIR = join(process.cwd(), "node_modules", "destack", "themes");

export async function GET(request: NextRequest) {
  const themeName = request.nextUrl.searchParams.get("name");
  if (!themeName) {
    return NextResponse.json(
      { error: "Query param 'name' is required" },
      { status: 400 }
    );
  }

  const folderPath = join(THEMES_DIR, themeName);

  try {
    const entries = await readdir(folderPath, { withFileTypes: true });
    const dirs = entries.filter((e) => e.isDirectory());

    const components = await Promise.all(
      dirs.map(async (dir) => {
        const indexPath = join(folderPath, dir.name, "index.html");
        const previewPath = join(folderPath, dir.name, "preview.png");
        try {
          const source = await readFile(indexPath, "utf-8");
          let preview = "";
          try {
            const png = await readFile(previewPath);
            const base64 = png.toString("base64");
            preview = `data:image/png;base64,${base64}`;
          } catch {}
          return { source, folder: dir.name, preview };
        } catch {
          return null;
        }
      })
    );

    return NextResponse.json(components.filter(Boolean));
  } catch {
    return NextResponse.json(
      { error: `Theme '${themeName}' not found` },
      { status: 404 }
    );
  }
}
