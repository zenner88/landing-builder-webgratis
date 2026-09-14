"use client";

import dynamic from "next/dynamic";

const GrapesEditor = dynamic(
  () => import("@/components/grapes-editor"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full items-center justify-center bg-background text-sm text-muted-foreground">
        <div className="flex flex-col items-center gap-3">
          <div className="size-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <p className="text-xs font-medium animate-pulse">Menyiapkan workspace editor...</p>
        </div>
      </div>
    ),
  }
);

type DomainOption = {
  id: number;
  host: string;
};

type PageData = {
  id: number;
  slug: string;
  title: string;
  published: boolean;
  metaPixelId: string | null;
  domainId: number | null;
  domain?: { host: string } | null;
};

type Props = {
  pageId: number;
  slug: string;
  pageData?: PageData;
  domains?: DomainOption[];
};

export function DestackEditor({ pageId, slug, pageData, domains }: Props) {
  return (
    <GrapesEditor
      pageId={pageId}
      slug={slug}
      pageData={pageData}
      domains={domains}
    />
  );
}
