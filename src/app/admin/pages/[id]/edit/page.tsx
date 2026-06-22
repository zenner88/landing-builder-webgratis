import { notFound } from "next/navigation";
import Link from "next/link";
import { ChevronLeft, ExternalLink } from "lucide-react";

import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EditorShell, PageActions } from "./editor-shell";

export const dynamic = "force-dynamic";

export default async function EditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const page = await prisma.page.findUnique({ where: { id } });
  if (!page) notFound();

  return (
    <div className="flex h-screen flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-background px-4 py-2">
        <div className="flex items-center gap-3">
          <Button asChild variant="ghost" size="sm">
            <Link href="/admin/pages">
              <ChevronLeft className="mr-1 h-4 w-4" /> Back
            </Link>
          </Button>
          <div>
            <p className="text-sm font-semibold">{page.title}</p>
            <p className="text-xs text-muted-foreground">/p/{page.slug}</p>
          </div>
          {page.published ? (
            <Badge>Published</Badge>
          ) : (
            <Badge variant="secondary">Draft</Badge>
          )}
        </div>
        <div className="flex items-center gap-2">
          {page.published ? (
            <Button asChild variant="outline" size="sm">
              <Link href={`/p/${page.slug}`} target="_blank">
                <ExternalLink className="mr-2 h-4 w-4" /> View live
              </Link>
            </Button>
          ) : null}
          <PageActions id={page.id} published={page.published} />
        </div>
      </div>
      <div className="relative flex-1 overflow-hidden">
        <EditorShell
          pageId={page.id}
          slug={page.slug}
          initialHtml={page.html}
        />
      </div>
    </div>
  );
}
