import { notFound } from "next/navigation";
import Link from "next/link";
import { ChevronLeft, ExternalLink } from "lucide-react";

import { apiGet } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PageActions } from "./editor-shell";
import { DestackEditor } from "./destack-editor";

export const dynamic = "force-dynamic";

type PageData = {
  id: string;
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

  let page: PageData;
  try {
    page = await apiGet<PageData>(`/api/pages/${id}`);
  } catch {
    notFound();
  }

  return (
    <div className="flex h-screen flex-col bg-zinc-950">
      <div className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-zinc-800 bg-zinc-950 px-4 md:px-6">
        <div className="flex items-center gap-3">
          <Button asChild variant="ghost" size="sm" className="text-zinc-400 hover:text-white hover:bg-zinc-900 h-9 px-3">
            <Link href="/admin/pages">
              <ChevronLeft className="mr-1.5 h-4 w-4" /> Kembali
            </Link>
          </Button>
          <div className="w-[1px] h-6 bg-zinc-800 hidden sm:block" />
          <div className="min-w-0">
            <p className="text-sm font-bold text-white truncate max-w-[150px] sm:max-w-xs">{page.title}</p>
            <p className="text-[10px] text-zinc-500 font-mono tracking-tight truncate">/p/{page.slug}</p>
          </div>
          <div className="hidden sm:block">
            {page.published ? (
              <Badge className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-none text-[10px] py-0 px-2 h-5 font-medium flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Live
              </Badge>
            ) : (
              <Badge variant="secondary" className="bg-zinc-800 text-zinc-400 border border-zinc-700 shadow-none text-[10px] py-0 px-2 h-5 font-medium flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-zinc-500" />
                Draft
              </Badge>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
          {page.published ? (
            <Button asChild variant="outline" size="sm" className="h-9 text-xs border-zinc-800 hover:bg-zinc-900 hover:text-white text-zinc-300">
              <a href={`/p/${page.slug}`} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="mr-1.5 h-3.5 w-3.5" /> Lihat Live
              </a>
            </Button>
          ) : null}
          <PageActions id={page.id} published={page.published} />
        </div>
      </div>

      <div className="relative flex-1 overflow-hidden bg-zinc-900">
        <DestackEditor pageId={page.id} slug={page.slug} />
      </div>
    </div>
  );
}
