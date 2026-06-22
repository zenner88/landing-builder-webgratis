import { notFound } from "next/navigation";
import type { Metadata } from "next";

import { apiGet } from "@/lib/api";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
};

type PublicPage = {
  html: string;
  title: string;
};

async function loadPage(slug: string): Promise<PublicPage | null> {
  try {
    return await apiGet<PublicPage>(`/api/pages/public/${slug}`);
  } catch {
    return null;
  }
}

function renderHtml(html: string): string {
  try {
    const data = JSON.parse(html);
    if (data["gjs-html"] || data.html) {
      const css = data["gjs-css"] || data.css || "";
      const bodyHtml = data["gjs-html"] || data.html || "";
      return `<style>${css}</style>${bodyHtml}`;
    }
  } catch {}
  return html;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = await loadPage(slug);
  if (!page) return { title: "Not found" };
  return { title: page.title };
}

export default async function PublicLandingPage({ params }: Props) {
  const { slug } = await params;
  const page = await loadPage(slug);

  if (!page) notFound();

  return (
    <div
      className="min-h-screen"
      dangerouslySetInnerHTML={{ __html: renderHtml(page.html) }}
    />
  );
}
