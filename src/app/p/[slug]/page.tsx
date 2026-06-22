import { notFound } from "next/navigation";
import type { Metadata } from "next";

import { api } from "@/lib/api";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
};

type PageData = {
  html: string;
  title: string;
};

async function loadPage(slug: string) {
  try {
    return await api<PageData>(`/api/pages/public/${slug}`);
  } catch {
    return null;
  }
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
      dangerouslySetInnerHTML={{ __html: page.html }}
    />
  );
}
