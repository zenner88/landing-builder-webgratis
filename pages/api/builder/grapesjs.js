import { createTextId, db, nowDate } from "@/backend/utils/kysely";

export default async function handler(req, res) {
  const slug = req.query.slug;
  if (!slug) return res.status(400).json({ error: "Missing slug" });

  if (req.method === "POST") {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    const now = nowDate();
    await db
      .insertInto("Page")
      .values({
        id: createTextId(),
        slug,
        title: slug,
        html: JSON.stringify(body),
        published: false,
        updatedAt: now,
      })
      .onConflict((oc) =>
        oc.column("slug").doUpdateSet({
          html: JSON.stringify(body),
          updatedAt: now,
        })
      )
      .execute();
    return res.status(200).json({ status: "ok" });
  }

  if (req.method === "GET") {
    const page = await db
      .selectFrom("Page")
      .select("html")
      .where("slug", "=", slug)
      .executeTakeFirst();

    if (!page || !page.html) return res.status(200).json({});

    // Try JSON (new format with html/css/components/styles)
    try {
      return res.status(200).json(JSON.parse(page.html));
    } catch {
      // Raw HTML (old destack format) — wrap it
      return res.status(200).json({
        html: page.html,
        css: "",
        components: page.html,
        styles: "[]",
      });
    }
  }

  return res.status(405).json({ error: "Method not allowed" });
}
