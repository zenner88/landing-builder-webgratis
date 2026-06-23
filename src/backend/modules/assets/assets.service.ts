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

const PAGE_SIZE_OPTIONS = [12, 24, 48, 96] as const;
const DEFAULT_PAGE_SIZE = 24;

export type AssetItem = {
  src: string;
  type: string;
  name: string;
};

export type ListAssetsInput = {
  page?: number;
  pageSize?: number;
  search?: string;
};

export type PaginatedAssetsResult = {
  data: AssetItem[];
  pagination: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
};

function sanitizeBaseName(name: string) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

function getDisplayName(key: string) {
  const parts = key.replace("uploads/", "").split("/");
  return parts[parts.length - 1];
}

function normalizePage(value?: number) {
  if (!Number.isFinite(value) || !value) return 1;
  return Math.max(1, Math.floor(value));
}

function normalizePageSize(value?: number) {
  if (!value) return DEFAULT_PAGE_SIZE;
  return PAGE_SIZE_OPTIONS.includes(value as (typeof PAGE_SIZE_OPTIONS)[number])
    ? value
    : DEFAULT_PAGE_SIZE;
}

export async function listAssets(input: ListAssetsInput = {}): Promise<PaginatedAssetsResult> {
  const files = await storage.listFiles("uploads/", ALLOWED_EXTENSIONS);
  const page = normalizePage(input.page);
  const pageSize = normalizePageSize(input.pageSize);
  const search = input.search?.trim().toLowerCase() ?? "";

  const assets = files
    .sort((a, b) => b.mtimeMs - a.mtimeMs)
    .map((file) => ({
      src: `/api/assets/${file.name}`,
      type: "image",
      name: file.name,
    }));

  const filtered = search
    ? assets.filter((asset) => getDisplayName(asset.name).toLowerCase().includes(search))
    : assets;

  const totalItems = filtered.length;
  const totalPages = totalItems === 0 ? 1 : Math.ceil(totalItems / pageSize);
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize;
  const data = filtered.slice(start, start + pageSize);

  return {
    data,
    pagination: {
      page: safePage,
      pageSize,
      totalItems,
      totalPages,
      hasNextPage: safePage < totalPages,
      hasPreviousPage: safePage > 1,
    },
  };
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
