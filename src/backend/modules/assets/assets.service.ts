import { randomUUID } from "node:crypto";
import path from "node:path";
import * as storage from "@/backend/utils/storage";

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

export async function listAssets() {
  const files = await storage.listFiles("uploads/", ALLOWED_EXTENSIONS);

  return files
    .sort((a, b) => b.mtimeMs - a.mtimeMs)
    .map((file) => ({
      src: `/api/assets/${file.name}`,
      type: "image",
      name: file.name,
    }));
}

export async function deleteAsset(key: string) {
  await storage.deleteFile(key);
}

export async function uploadAssets(formData: FormData) {
  const files = Array.from(formData.values()).filter(
    (entry): entry is File => entry instanceof File && entry.size > 0
  );

  if (!files.length) return null;

  const uploaded = await Promise.all(
    files.map(async (entry) => {
      if (!(entry instanceof File)) return null;

      const extension = path.extname(entry.name).toLowerCase();
      if (!ALLOWED_EXTENSIONS.has(extension)) return null;

      const baseName = sanitizeBaseName(path.basename(entry.name, extension)) || "image";
      const filename = `uploads/${baseName}-${randomUUID()}${extension}`;
      const buffer = Buffer.from(await entry.arrayBuffer());

      await storage.writeFile(filename, buffer);

      return {
        src: `/api/assets/${filename}`,
        type: "image",
        name: filename,
      };
    })
  );

  return uploaded.filter(
    (asset): asset is NonNullable<typeof asset> => Boolean(asset)
  );
}
