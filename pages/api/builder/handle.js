import { prisma } from "@/backend/utils/prisma";
import fs from "node:fs/promises";
import path from "node:path";

function getBody(req) {
  return new Promise((resolve) => {
    if (!req.body) {
      let buffer = "";
      req.on("data", (chunk) => {
        buffer += chunk;
      });
      req.on("end", () => {
        resolve(buffer);
      });
    } else {
      resolve(req.body);
    }
  });
}

export default async function handler(req, res) {
  const type = req.query.type;

  if (type === "data") {
    const slug = (req.query.path || "/").replace(/^\//, "");
    if (!slug) return res.status(400).json({ error: "Invalid path" });

    if (req.method === "POST") {
      const html = await getBody(req);
      await prisma.page.upsert({
        where: { slug },
        update: { html },
        create: { slug, title: slug, html, published: false },
      });
      return res.status(200).send("");
    }

    const page = await prisma.page.findUnique({
      where: { slug },
      select: { html: true },
    });
    if (page) return res.status(200).send(page.html);

    try {
      const filePath = path.join(process.cwd(), "data", `${slug}.html`);
      const html = await fs.readFile(filePath, "utf-8");
      await prisma.page.upsert({
        where: { slug },
        update: { html },
        create: { slug, title: slug, html, published: false },
      });
      return res.status(200).send(html);
    } catch {
      return res.status(200).send("");
    }
  }

  const { handleEditor } = await import("destack/build/server");
  return handleEditor(req, res);
}

export const config = { api: { bodyParser: false } };
