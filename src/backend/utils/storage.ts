import { mkdir, readdir, stat, writeFile as fsWriteFile } from "node:fs/promises";
import path from "node:path";

export async function ensureDir(dir: string) {
  await mkdir(dir, { recursive: true });
}

export async function writeFile(filePath: string, buffer: Buffer) {
  await ensureDir(path.dirname(filePath));
  await fsWriteFile(filePath, buffer);
}

export async function listFiles(dir: string, extensionFilter?: Set<string>) {
  await ensureDir(dir);

  const entries = await readdir(dir, { withFileTypes: true });
  const files = await Promise.all(
    entries
      .filter((entry) => entry.isFile())
      .map(async (entry) => {
        if (extensionFilter && !extensionFilter.has(path.extname(entry.name).toLowerCase())) {
          return null;
        }

        const fullPath = path.join(dir, entry.name);
        const fileStat = await stat(fullPath);

        return {
          name: entry.name,
          path: fullPath,
          size: fileStat.size,
          mtimeMs: fileStat.mtimeMs,
        };
      })
  );

  return files.filter((f): f is NonNullable<typeof f> => Boolean(f));
}
