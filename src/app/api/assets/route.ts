import { randomUUID } from "node:crypto";
import { mkdir, readdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";

import { NextResponse } from "next/server";

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");
const ALLOWED_EXTENSIONS = new Set([
  ".jpg",
  ".jpeg",
  ".png",
  ".gif",
  ".webp",
  ".svg",
  ".avif",
]);

function sanitizeBaseName(name: string) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

async function ensureUploadDir() {
  await mkdir(UPLOAD_DIR, { recursive: true });
}

async function listAssets() {
  await ensureUploadDir();

  const entries = await readdir(UPLOAD_DIR, { withFileTypes: true });
  const files = await Promise.all(
    entries
      .filter((entry) => entry.isFile())
      .map(async (entry) => {
        const extension = path.extname(entry.name).toLowerCase();
        if (!ALLOWED_EXTENSIONS.has(extension)) return null;

        const fullPath = path.join(UPLOAD_DIR, entry.name);
        const fileStat = await stat(fullPath);
        return {
          src: `/uploads/${entry.name}`,
          type: "image",
          name: entry.name,
          updatedAt: fileStat.mtimeMs,
        };
      })
  );

  return files
    .filter((file): file is NonNullable<typeof file> => Boolean(file))
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .map((file) => ({
      src: file.src,
      type: file.type,
      name: file.name,
    }));
}

export async function GET() {
  const assets = await listAssets();
  return NextResponse.json({ data: assets });
}

export async function POST(request: Request) {
  const formData = await request.formData();
  const files = Array.from(formData.values()).filter(
    (entry): entry is File => entry instanceof File && entry.size > 0
  );

  if (!files.length) {
    return NextResponse.json({ error: "No files uploaded" }, { status: 400 });
  }

  await ensureUploadDir();

  const uploaded = await Promise.all(
    files.map(async (entry) => {
      if (!(entry instanceof File)) return null;

      const extension = path.extname(entry.name).toLowerCase();
      if (!ALLOWED_EXTENSIONS.has(extension)) return null;

      const baseName = sanitizeBaseName(path.basename(entry.name, extension)) || "image";
      const filename = `${baseName}-${randomUUID()}${extension}`;
      const outputPath = path.join(UPLOAD_DIR, filename);
      const buffer = Buffer.from(await entry.arrayBuffer());

      await writeFile(outputPath, buffer);

      return {
        src: `/uploads/${filename}`,
        type: "image",
        name: filename,
      };
    })
  );

  const assets = uploaded.filter(
    (asset): asset is NonNullable<typeof asset> => Boolean(asset)
  );

  if (!assets.length) {
    return NextResponse.json(
      { error: "Only image uploads are supported" },
      { status: 400 }
    );
  }

  return NextResponse.json({ data: assets });
}
