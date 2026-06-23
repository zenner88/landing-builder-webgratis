import { notFound } from "next/navigation";
import Link from "next/link";
import { ChevronLeft, ExternalLink } from "lucide-react";

import { Button } from "@/components/ui/button";
import { PageActions } from "./editor-shell";
import { DestackEditor } from "./destack-editor";

export const dynamic = "force-dynamic";

type PageData = {
  id: number;
  slug: string;
  title: string;
  published: boolean;
};

export default async function EditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const { getPageById } = await import("@/backend/modules/pages/pages.service");
  const page = await getPageById(Number(id));
  if (!page) notFound();

  return (
    <div className="flex h-screen flex-col bg-background">
      <div className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-border bg-card px-4 md:px-6">
        <div className="flex items-center gap-3">
          <Button asChild variant="ghost" size="sm">
            <Link href="/admin/pages">
              <ChevronLeft className="mr-1.5 h-4 w-4" /> Kembali
            </Link>
          </Button>
          <div className="w-[1px] h-6 bg-border hidden sm:block" />
          <div className="min-w-0">
            <p className="text-sm font-extrabold text-foreground truncate max-w-[150px] sm:max-w-xs">{page.title}</p>
            <p className="text-[10px] text-muted-foreground font-mono tracking-tight truncate mt-0.5">/p/{page.slug}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {page.published ? (
            <Button asChild variant="outline" size="sm">
              <a href={`/p/${page.slug}`} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="mr-1.5 h-3.5 w-3.5" /> View Page
              </a>
            </Button>
          ) : null}
          <PageActions id={page.id} published={page.published} />
        </div>
      </div>

      <div className="relative flex-1 overflow-hidden bg-background">
        <DestackEditor pageId={page.id} slug={page.slug} />
      </div>
    </div>
  );
}
