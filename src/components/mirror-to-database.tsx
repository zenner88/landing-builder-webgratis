"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { ArrowLeft, Save, Eye, EyeOff, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";

// Destack's ContentProvider reads window.location.pathname and the destack
// HTTP API in development. SSR is disabled because destack assumes the
// browser environment.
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
  const [savingState, setSavingState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const lastPersistedRef = useRef<string>("");
  const [published, setPublished] = useState<boolean>(false);
  const [publishedPending, startPublishedTransition] = useTransition();
  const [publishedError, setPublishedError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void fetch(`/api/pages/${pageId}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { published?: boolean } | null) => {
        if (cancelled) return;
        if (typeof data?.published === "boolean") setPublished(data.published);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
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
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setPublishedError(data.error ?? "Gagal update publish state");
        return;
      }
      setPublished(next);
    });
  }

  useEffect(() => {
    let cancelled = false;
    const intervalRef = { current: undefined as ReturnType<typeof setInterval> | undefined };

    async function poll() {
      try {
        const res = await fetch(
          `/api/builder/handle?type=data&path=/${encodeURIComponent(slug)}&ext=html`,
          { cache: "no-store" }
        );
        if (!res.ok) return;
        const html = await res.text();
        if (cancelled) return;
        if (html && html !== "<div>Not found</div>" && html !== lastPersistedRef.current) {
          lastPersistedRef.current = html;
          setSavingState("saving");
          const save = await fetch(`/api/pages/${pageId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ html }),
          });
          if (cancelled) return;
          if (save.ok) {
            setSavingState("saved");
            setLastSavedAt(new Date());
          } else {
            setSavingState("error");
          }
        }
      } catch {
        /* ignore */
      }
    }

    intervalRef.current = setInterval(poll, 3000);
    void poll();

    return () => {
      cancelled = true;
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [pageId, slug]);

  async function syncNow() {
    setSavingState("saving");
    try {
      const res = await fetch(
        `/api/builder/handle?type=data&path=/${encodeURIComponent(slug)}&ext=html`,
        { cache: "no-store" }
      );
      const html = (await res.text()) ?? "";
      if (!html || html === "<div>Not found</div>") {
        setSavingState("idle");
        return;
      }
      const save = await fetch(`/api/pages/${pageId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ html }),
      });
      if (!save.ok) throw new Error();
      lastPersistedRef.current = html;
      setSavingState("saved");
      setLastSavedAt(new Date());
    } catch {
      setSavingState("error");
    }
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
              {savingState === "saving" && "Syncing to database..."}
              {savingState === "saved" &&
                lastSavedAt &&
                `Synced at ${lastSavedAt.toLocaleTimeString("id-ID")}`}
              {savingState === "error" && "Gagal sync ke database"}
              {savingState === "idle" && "Autosave aktif"}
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
          <Button type="button" size="sm" variant="ghost" onClick={syncNow}>
            <Save className="mr-2 h-4 w-4" /> Sync now
          </Button>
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
