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
        try {
          const source = await readFile(indexPath, "utf-8");
          return { source, folder: dir.name };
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
