import type { GetServerSideProps } from "next";
import Head from "next/head";
import { useEffect, useRef } from "react";

import { prisma } from "@/lib/prisma";
import { MirrorToDatabase } from "@/components/mirror-to-database";

type Props = {
  pageId: string;
  slug: string;
  title: string;
};

export const getServerSideProps: GetServerSideProps<Props> = async (ctx) => {
  const id = ctx.params?.id;
  if (typeof id !== "string") {
    return { notFound: true };
  }
  const page = await prisma.page.findUnique({
    where: { id },
    select: { id: true, slug: true, title: true, html: true },
  });
  if (!page) {
    return { notFound: true };
  }

  // Seed the destack filesystem html file from the DB so the editor shows
  // the current content the first time it loads. destack reads from
  // <cwd>/data/<slug>.html internally.
  const fs = await import("node:fs/promises");
  const path = await import("node:path");
  const dataDir = path.join(process.cwd(), "data");
  await fs.mkdir(dataDir, { recursive: true });
  const filePath = path.join(dataDir, `${page.slug}.html`);
  if (page.html && page.html.length > 0) {
    await fs.writeFile(filePath, page.html, "utf-8");
  }

  return {
    props: {
      pageId: page.id,
      slug: page.slug,
      title: page.title,
    },
  };
};

export default function EditPage({ pageId, slug, title }: Props) {
  // Re-route the in-page location to /<slug> so destack's ContentProvider
  // loads data/<slug>.html on the first render.
  const seededRef = useRef(false);
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (seededRef.current) return;
    seededRef.current = true;
    const target = `/${slug}`;
    if (window.location.pathname !== target) {
      window.history.replaceState(null, "", target);
    }
  }, [slug]);

  return (
    <>
      <Head>
        <title>{title} · Edit</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <MirrorToDatabase pageId={pageId} slug={slug} />
    </>
  );
}
