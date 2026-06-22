"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useTransition, useState } from "react";
import { ArrowLeft, Eye, EyeOff, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";

const ContentProvider = dynamic(
  () => import("destack").then((m) => m.ContentProvider),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-screen items-center justify-center bg-white text-sm text-muted-foreground">
        Loading editor...
      </div>
    ),
  }
);

type Props = {
  pageId: string;
  slug: string;
};

export function MirrorToDatabase({ pageId, slug }: Props) {
  const [published, setPublished] = useState<boolean>(false);
  const [publishedPending, startPublishedTransition] = useTransition();
  const [publishedError, setPublishedError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/pages/${pageId}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { published?: boolean } | null) => {
        if (typeof data?.published === "boolean") setPublished(data.published);
      })
      .catch(() => {});
  }, [pageId]);

  function togglePublish() {
    setPublishedError(null);
    startPublishedTransition(async () => {
      const next = !published;
      const res = await fetch(`/api/pages/${pageId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ published: next }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as {
          error?: string;
        };
        setPublishedError(data.error ?? "Gagal update publish state");
        return;
      }
      setPublished(next);
    });
  }

  return (
    <div className="flex h-screen flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-background px-4 py-2">
        <div className="flex items-center gap-3">
          <Button asChild variant="ghost" size="sm">
            <Link href="/admin/pages">
              <ArrowLeft className="mr-1 h-4 w-4" /> Back
            </Link>
          </Button>
          <div>
            <p className="text-sm font-semibold">Editing · /p/{slug}</p>
            <p className="text-xs text-muted-foreground">
              Changes are saved automatically
            </p>
          </div>
          {published ? (
            <span className="rounded-md border border-transparent bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">
              Published
            </span>
          ) : (
            <span className="rounded-md border bg-secondary px-2 py-0.5 text-xs font-semibold text-secondary-foreground">
              Draft
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {publishedError ? (
            <span className="text-xs text-destructive">{publishedError}</span>
          ) : null}
          <Button
            type="button"
            size="sm"
            variant={published ? "outline" : "default"}
            onClick={togglePublish}
            disabled={publishedPending}
          >
            {publishedPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : published ? (
              <EyeOff className="mr-2 h-4 w-4" />
            ) : (
              <Eye className="mr-2 h-4 w-4" />
            )}
            {published ? "Unpublish" : "Publish"}
          </Button>
        </div>
      </div>
      <div className="relative flex-1 overflow-auto bg-white">
        <ContentProvider standaloneServer={false} />
      </div>
    </div>
  );
}
