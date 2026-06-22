import { notFound } from "next/navigation";
import type { Metadata } from "next";

import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
};

async function loadPage(slug: string) {
  return prisma.page.findUnique({
    where: { slug },
    select: { html: true, title: true, published: true },
  });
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
  if (!page.published) notFound();

  return (
    <div
      className="min-h-screen"
      // The HTML comes from the trusted page editor (admin-only) and
      // contains the full landing page document/body content produced by
      // Destack. We render it verbatim.
      dangerouslySetInnerHTML={{ __html: page.html }}
    />
  );
}
