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
    select: { id: true, slug: true, title: true },
  });
  if (!page) {
    return { notFound: true };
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
