"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Save, Eye, EyeOff, Loader2 } from "lucide-react";

import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { DestackEditor } from "./destack-editor";

type PageActionsProps = {
  id: string;
  published: boolean;
};

export function PageActions({ id, published }: PageActionsProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function togglePublish() {
    setError(null);
    startTransition(async () => {
      try {
        await api(`/api/pages/${id}`, {
          method: "PATCH",
          body: { published: !published },
        });
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal update status");
      }
    });
  }

  return (
    <div className="flex items-center gap-2.5">
      {error ? <span className="text-[11px] text-destructive font-medium">{error}</span> : null}
      <Button
        type="button"
        variant={published ? "ghost" : "default"}
        size="sm"
        className={cn(
          "h-9 text-xs transition-all",
          published 
            ? "border border-zinc-800 text-zinc-300 hover:bg-zinc-900 hover:text-white" 
            : "bg-violet-600 hover:bg-violet-700 text-white shadow-md shadow-violet-600/10"
        )}
        onClick={togglePublish}
        disabled={pending}
      >
        {pending ? (
          <>
            <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
            Proses...
          </>
        ) : published ? (
          <>
            <EyeOff className="mr-1.5 h-3.5 w-3.5" />
            Tarik Publikasi
          </>
        ) : (
          <>
            <Eye className="mr-1.5 h-3.5 w-3.5" />
            Publikasikan
          </>
        )}
      </Button>
    </div>
  );
}

type EditorShellProps = {
  pageId: string;
  slug: string;
  initialHtml: string;
};

export function EditorShell({ pageId, slug, initialHtml }: EditorShellProps) {
  const [savingState, setSavingState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const lastPersistedRef = useRef<string>(initialHtml);
  const pendingSaveRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Poll the destack filesystem-backed HTML and sync to Postgres when it
  // differs from what we have stored. Destack saves the HTML to
  // data/<slug>.html via the editor; we mirror it into the Page row.
  useEffect(() => {
    let cancelled = false;
    const pendingRef = pendingSaveRef.current;

    async function poll() {
      try {
        const res = await fetch(
          `/api/builder/handle?path=/${encodeURIComponent(slug)}&ext=html`,
          { cache: "no-store" }
        );
        if (!res.ok) return;
        const html = await res.text();
        if (cancelled) return;
        if (html && html !== lastPersistedRef.current) {
          lastPersistedRef.current = html;
          setSavingState("saving");
          try {
            await api(`/api/pages/${pageId}`, {
              method: "PATCH",
              body: { html },
            });
            setSavingState("saved");
            setLastSavedAt(new Date());
          } catch {
            setSavingState("error");
          }
        }
      } catch {
        /* ignore */
      }
    }

    const interval = setInterval(poll, 3000);
    // Also poll immediately on mount
    void poll();

    return () => {
      cancelled = true;
      clearInterval(interval);
      if (pendingRef) clearTimeout(pendingRef);
    };
  }, [pageId, slug]);

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2 border-b bg-muted/30 px-4 py-1.5 text-xs text-muted-foreground">
        <span>Editor · /p/{slug}</span>
        <span>
          {savingState === "saving" && "Syncing to database..."}
          {savingState === "saved" && lastSavedAt && `Synced at ${lastSavedAt.toLocaleTimeString("id-ID")}`}
          {savingState === "error" && "Gagal sync ke database"}
          {savingState === "idle" && "Autosave aktif"}
        </span>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={async () => {
            setSavingState("saving");
            try {
              const res = await fetch(
                `/api/builder/handle?path=/${encodeURIComponent(slug)}&ext=html`,
                { cache: "no-store" }
              );
              const html = (await res.text()) ?? "";
              await api(`/api/pages/${pageId}`, {
                method: "PATCH",
                body: { html },
              });
              lastPersistedRef.current = html;
              setSavingState("saved");
              setLastSavedAt(new Date());
            } catch {
              setSavingState("error");
            }
          }}
        >
          <Save className="mr-2 h-4 w-4" /> Sync now
        </Button>
      </div>
      <div className="relative flex-1 overflow-auto bg-white">
        <DestackEditor pageId={pageId} slug={slug} />
      </div>
    </div>
  );
}
