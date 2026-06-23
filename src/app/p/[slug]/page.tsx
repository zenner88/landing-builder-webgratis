import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { getPublicPage } from "@/backend/modules/pages/pages.service";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
};

async function loadPage(slug: string) {
  try {
    const headersList = await headers();
    const host = headersList.get("x-forwarded-host") || headersList.get("host") || "";
    return await getPublicPage(slug, host);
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
    <>
      {page.css && (
        <style dangerouslySetInnerHTML={{ __html: page.css }} />
      )}
      <div
        className="min-h-screen"
        dangerouslySetInnerHTML={{ __html: page.html }}
      />
    </>
  );
}
