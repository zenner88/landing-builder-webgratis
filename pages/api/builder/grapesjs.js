import { prisma } from "@/backend/utils/prisma";

export default async function handler(req, res) {
  const slug = req.query.slug;
  if (!slug) return res.status(400).json({ error: "Missing slug" });

  if (req.method === "POST") {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    await prisma.page.upsert({
      where: { slug },
      update: { html: JSON.stringify(body) },
      create: {
        slug,
        title: slug,
        html: JSON.stringify(body),
        published: false,
      },
    });
    return res.status(200).json({ status: "ok" });
  }

  if (req.method === "GET") {
    const page = await prisma.page.findUnique({
      where: { slug },
      select: { html: true },
    });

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
