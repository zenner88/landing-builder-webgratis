import { createTextId, db, nowDate } from "@/backend/utils/kysely";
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
      const now = nowDate();
      await db
        .insertInto("Page")
        .values({ id: createTextId(), slug, title: slug, html, published: false, updatedAt: now })
        .onConflict((oc) =>
          oc.column("slug").doUpdateSet({
            html,
            updatedAt: now,
          })
        )
        .execute();
      return res.status(200).send("");
    }

    const page = await db
      .selectFrom("Page")
      .select("html")
      .where("slug", "=", slug)
      .executeTakeFirst();
    if (page) return res.status(200).send(page.html);

    try {
      const filePath = path.join(process.cwd(), "data", `${slug}.html`);
      const html = await fs.readFile(filePath, "utf-8");
      const now = nowDate();
      await db
        .insertInto("Page")
        .values({ id: createTextId(), slug, title: slug, html, published: false, updatedAt: now })
        .onConflict((oc) =>
          oc.column("slug").doUpdateSet({
            html,
            updatedAt: now,
          })
        )
        .execute();
      return res.status(200).send(html);
    } catch {
      return res.status(200).send("");
    }
  }

  const { handleEditor } = await import("destack/build/server");
  return handleEditor(req, res);
}

export const config = { api: { bodyParser: false } };
