import { notFound, redirect } from "next/navigation";
import { getCurrentSession } from "@/backend/utils/auth";
import { getPageById } from "@/backend/modules/pages/pages.service";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
};

function parseContent(htmlField: string): { html: string; css: string } {
  try {
    const parsed = JSON.parse(htmlField);
    if (typeof parsed === "object" && parsed !== null) {
      return {
        html: typeof parsed.html === "string" ? parsed.html : "",
        css: typeof parsed.css === "string" ? parsed.css : "",
      };
    }
  } catch {}
  return { html: htmlField, css: "" };
}

let cachedTitle = "";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const page = await getPageById(Number(id));
  if (page) cachedTitle = page.title;
  return { title: page ? `${page.title} — Preview` : "Preview" };
}

export default async function TemplatePreview({ params }: Props) {
  const session = await getCurrentSession();
  if (!session) redirect("/admin/login");

  const { id } = await params;
  const page = await getPageById(Number(id));
  if (!page || !page.isTemplate) notFound();

  const { html, css } = parseContent(page.html);

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <style>{css}</style>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "10px 20px",
          background: "#fff",
          borderBottom: "1px solid #e2e8f0",
          position: "sticky",
          top: 0,
          zIndex: 100,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <a
            href="/admin/templates"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "6px 14px",
              borderRadius: 8,
              textDecoration: "none",
              fontSize: 13,
              fontWeight: 600,
              color: "#475569",
              border: "1px solid #e2e8f0",
            }}
          >
            &larr; Kembali
          </a>
          <span style={{ fontSize: 14, fontWeight: 600, color: "#0f172a" }}>
            {page.title}
          </span>
        </div>
        <a
          href="/admin/templates"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            padding: "8px 20px",
            borderRadius: 8,
            textDecoration: "none",
            fontSize: 13,
            fontWeight: 600,
            background: "#6366f1",
            color: "#fff",
          }}
        >
          Gunakan Template
        </a>
      </div>
      <div
        style={{ maxWidth: 1100, margin: "0 auto", background: "#fff", width: "100%" }}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  );
}
