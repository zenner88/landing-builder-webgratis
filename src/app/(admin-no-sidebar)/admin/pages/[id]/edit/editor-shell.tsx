"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Save, Eye, EyeOff, Loader2, Settings } from "lucide-react";

import { api } from "@/lib/api";
import { buildPublicPagePath } from "@/lib/public-page";
import { appToast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { EditPageDialog } from "@/app/admin/pages/edit-page-dialog";

import { DestackEditor } from "./destack-editor";

type PageActionsProps = {
  page: {
    id: number;
    title: string;
    slug: string;
    published: boolean;
    domainId: number | null;
    metaPixelId: string | null;
  };
  domains: Array<{ id: number; host: string }>;
};

export function PageActions({ page, domains }: PageActionsProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [isEditOpen, setIsEditOpen] = useState(false);

  function togglePublish() {
    startTransition(async () => {
      try {
        await api(`/api/pages/${page.id}`, {
          method: "PATCH",
          body: { published: !page.published },
        });
        appToast.success(page.published ? "Publikasi ditarik" : "Halaman dipublikasikan");
        router.refresh();
      } catch (err) {
        appToast.error(err instanceof Error ? err.message : "Gagal update status");
      }
    });
  }

  return (
    <div className="flex items-center gap-2.5">
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setIsEditOpen(true)}
        disabled={pending}
      >
        <Settings className="mr-1.5 h-3.5 w-3.5 text-muted-foreground" />
        Edit Info
      </Button>

      <Button
        type="button"
        variant={page.published ? "outline" : "default"}
        size="sm"
        onClick={togglePublish}
        disabled={pending}
      >
        {pending ? (
          <>
            <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
            Proses...
          </>
        ) : page.published ? (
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

      <EditPageDialog
        page={page}
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        domains={domains}
      />
    </div>
  );
}

type EditorShellProps = {
  pageId: number;
  slug: string;
  initialHtml: string;
};

export function EditorShell({ pageId, slug, initialHtml }: EditorShellProps) {
  const [savingState, setSavingState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const lastPersistedRef = useRef<string>(initialHtml);
  const pendingSaveRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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
    void poll();

    return () => {
      cancelled = true;
      clearInterval(interval);
      if (pendingRef) clearTimeout(pendingRef);
    };
  }, [pageId, slug]);

  async function manualSync() {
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
      appToast.success("Tersinkron ke database");
    } catch (err) {
      setSavingState("error");
      appToast.error(err instanceof Error ? err.message : "Gagal sync ke database");
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2 border-b bg-muted/30 px-4 py-1.5 text-xs text-muted-foreground">
        <span>Editor · {buildPublicPagePath(slug)}</span>
        <span>
          {savingState === "saving" && "Syncing to database..."}
          {savingState === "saved" && lastSavedAt && `Synced at ${lastSavedAt.toLocaleTimeString("id-ID")}`}
          {savingState === "error" && "Gagal sync ke database"}
          {savingState === "idle" && "Autosave aktif"}
        </span>
        <Button type="button" size="sm" variant="ghost" onClick={manualSync}>
          <Save className="mr-2 h-4 w-4" /> Sync now
        </Button>
      </div>
      <div className="relative flex-1 overflow-auto bg-white">
        <DestackEditor pageId={pageId} slug={slug} />
      </div>
    </div>
  );
}
