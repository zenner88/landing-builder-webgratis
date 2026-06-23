"use client";

import dynamic from "next/dynamic";

const GrapesEditor = dynamic(
  () => import("@/components/grapes-editor"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full items-center justify-center bg-white text-sm text-muted-foreground">
        Loading editor...
      </div>
    ),
  }
);

type Props = {
  pageId: number;
  slug: string;
};

export function DestackEditor({ pageId, slug }: Props) {
  return <GrapesEditor pageId={pageId} slug={slug} hideHeader />;
}
