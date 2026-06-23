"use client";

import { useEffect, useRef, useState, useTransition, useCallback } from "react";
import Link from "next/link";
import { ArrowLeft, Eye, EyeOff, Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";

const THEMES = [
  { folder: "flowbite", label: "Flowbite" },
  { folder: "hyperui", label: "HyperUI" },
  { folder: "preline", label: "Preline" },
  { folder: "meraki-light", label: "Meraki Light" },
  { folder: "flowrift", label: "Flowrift" },
  { folder: "tailblocks", label: "Tailblocks" },
];

const CANVAS_STYLE_COPY_ATTR = "data-canvas-style-copy";

type Props = { pageId: number; slug: string; hideHeader?: boolean };
type ThemeComponent = { folder: string; source: string };
type AssetItem = { src: string; type?: string; name?: string };
type GrapesEditorInstance = {
  AssetManager: {
    add: (assets: AssetItem[] | AssetItem | string) => void;
  };
  BlockManager: {
    add: (
      id: string,
      block: {
        label: string;
        content: string;
        category: string;
        media?: string;
      }
    ) => void;
  };
  Canvas: { getDocument: () => Document | null };
  Panels: {
    addButton: (
      panelId: string,
      button: {
        id: string;
        className?: string;
        label?: string;
        command: string;
        attributes?: Record<string, string>;
      }
    ) => void;
  };
  Commands: {
    add: (
      id: string,
      command: {
        run: (editor: GrapesEditorInstance) => void;
      }
    ) => void;
  };
  destroy: () => void;
  getComponents: () => unknown;
  getCss: () => string;
  getHtml: () => string;
  getSelected: () => {
    get: (key: string) => string | undefined;
    set: (key: string, value: string) => void;
  } | null;
  getStyle: () => unknown;
  on: (event: string, callback: (...args: unknown[]) => void) => void;
  runCommand: (
    id: string,
    options?: {
      target?: ReturnType<GrapesEditorInstance["getSelected"]>;
      types?: string[];
    }
  ) => void;
  setComponents: (value: string | unknown) => void;
  setStyle: (value: string | unknown) => void;
};

function getCanvasStylesheets() {
  return Array.from(
    document.head.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')
  )
    .map((node) => node.href)
    .filter(Boolean);
}

function escapeHtml(text: string) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function renderBlockLabel(name: string) {
  const safeName = escapeHtml(name);
  return `
    <div style="display:flex;flex-direction:column;align-items:center;gap:8px;padding:6px 4px;text-align:center;">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 64 64"
        width="64"
        height="64"
        aria-hidden="true"
        style="display:block;width:64px;height:64px;border:1px solid rgba(255,255,255,0.12);border-radius:8px;background:#f3f4f6;"
      >
        <rect x="0" y="0" width="64" height="64" rx="8" fill="#f3f4f6" />
        <rect x="8" y="10" width="48" height="10" rx="3" fill="#d1d5db" />
        <rect x="8" y="26" width="34" height="6" rx="3" fill="#9ca3af" />
        <rect x="8" y="36" width="48" height="6" rx="3" fill="#d1d5db" />
        <rect x="8" y="48" width="24" height="6" rx="3" fill="#9ca3af" />
      </svg>
      <span style="display:block;font-size:12px;line-height:1.2;white-space:normal;">${safeName}</span>
    </div>
  `;
}

function syncCanvasStyles(editor: {
  Canvas: { getDocument: () => Document | null };
}) {
  const canvasDocument = editor.Canvas.getDocument();
  if (!canvasDocument?.head) return;

  canvasDocument.head
    .querySelectorAll(`[${CANVAS_STYLE_COPY_ATTR}="true"]`)
    .forEach((node: Element) => node.remove());

  // Copy style tags
  document.head
    .querySelectorAll<HTMLStyleElement>("style")
    .forEach((node) => {
      const style = canvasDocument.createElement("style");
      
      let cssText = "";
      try {
        if (node.sheet) {
          cssText = Array.from(node.sheet.cssRules)
            .map((rule) => rule.cssText)
            .join("\n");
        }
      } catch {}

      if (!cssText) {
        cssText = node.textContent || "";
      }

      style.textContent = cssText;
      style.setAttribute(CANVAS_STYLE_COPY_ATTR, "true");
      canvasDocument.head.appendChild(style);
    });

  // Copy link tags
  document.head
    .querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')
    .forEach((node) => {
      const link = canvasDocument.createElement("link");
      link.rel = "stylesheet";
      link.href = node.href;
      link.setAttribute(CANVAS_STYLE_COPY_ATTR, "true");
      canvasDocument.head.appendChild(link);
    });
}

export default function GrapesEditor({ pageId, slug, hideHeader }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<GrapesEditorInstance | null>(null);
  const [ready, setReady] = useState(false);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [published, setPublished] = useState<boolean>(false);
  const [publishedPending, startPublishedTransition] = useTransition();
  const [publishedError, setPublishedError] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<string>("");

  useEffect(() => {
    api<{ published?: boolean } | null>(`/api/pages/${pageId}`)
      .then((data) => {
        if (typeof data?.published === "boolean") setPublished(data.published);
      })
      .catch(() => {});
  }, [pageId]);

  const save = useCallback(async () => {
    const editor = editorRef.current;
    if (!editor) return;
    setSaveStatus("Saving...");
    try {
      const data = {
        html: editor.getHtml(),
        css: editor.getCss(),
        components: JSON.stringify(editor.getComponents()),
        styles: JSON.stringify(editor.getStyle()),
      };
      await api(`/api/builder/grapesjs?slug=${slug}`, {
        method: "POST",
        body: data,
      });
      setSaveStatus("Saved");
      setTimeout(() => setSaveStatus(""), 3000);
    } catch {
      setSaveStatus("Save failed");
      setTimeout(() => setSaveStatus(""), 3000);
    }
  }, [slug]);

  const debouncedSave = useCallback(() => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(save, 800);
  }, [save]);

  useEffect(() => {
    if (!containerRef.current || editorRef.current) return;

    let cancelled = false;
    let observer: MutationObserver | null = null;

    (async () => {
      const grapesjs = (await import("grapesjs")).default;
      if (cancelled || !containerRef.current) return;
      const existingAssets = await api<{ data?: AssetItem[] }>("/api/assets?pageSize=96")
        .then((data) => data.data ?? [])
        .catch(() => [] as AssetItem[]);

      const editor = grapesjs.init({
        container: containerRef.current,
        height: "100%",
        storageManager: false,
        undoManager: { trackSelection: true },
        avoidInlineStyle: true,
        assetManager: {
          assets: existingAssets,
          upload: "/api/assets",
          uploadName: "files",
          autoAdd: true,
          multiUpload: true,
          showUrlInput: true,
        },
        canvas: {
          styles: getCanvasStylesheets(),
        },
      }) as GrapesEditorInstance;

      editor.Commands.add("custom:open-assets", {
        run(currentEditor) {
          const selected = currentEditor.getSelected();
          currentEditor.runCommand("open-assets", {
            target: selected ?? undefined,
            types: ["image"],
          });
        },
      });

      editor.Panels.addButton("options", {
        id: "open-assets",
        label: "Assets",
        command: "custom:open-assets",
        attributes: {
          title: "Assets",
        },
      });

      editor.on("load", () => {
        syncCanvasStyles(editor);
      });

      editor.on("asset:upload:response", (response: unknown) => {
        const payload =
          response && typeof response === "object" && "data" in response
            ? (response as { data?: AssetItem[] }).data
            : [];

        if (payload?.length) {
          editor.AssetManager.add(payload);
        }
      });

      // Load saved data
      try {
        const data = await api<Record<string, unknown>>(`/api/builder/grapesjs?slug=${slug}`);
        const hasData = data && Object.keys(data).length > 0;
          if (hasData) {
            const html = data.html || data["gjs-html"] || "";
            const css = data.css || data["gjs-css"] || "";
            const components =
              data.components || data["gjs-components"] || html;
            const styles = data.styles || data["gjs-styles"] || css;

            if (styles && styles !== css) {
              try {
                editor.setStyle(JSON.parse(styles as string));
              } catch {
                editor.setStyle(styles as string);
              }
            } else if (css) {
              editor.setStyle(css);
            }
            if (components && components !== html) {
              try {
                editor.setComponents(JSON.parse(components as string));
              } catch {
                editor.setComponents(components as string);
              }
            } else if (html) {
              editor.setComponents(html);
            }
          }
      } catch {}

      syncCanvasStyles(editor);

      // Autosave on changes
      editor.on("update", debouncedSave);
      editor.on("component:add", debouncedSave);
      editor.on("component:remove", debouncedSave);
      editor.on("component:update", debouncedSave);

      // Load destack theme blocks
      const bm = editor.BlockManager;

      // Load theme blocks in parallel to speed up initialization under laggy networks
      await Promise.all(
        THEMES.map(async (theme) => {
          try {
            const components = await api<ThemeComponent[]>(
              `/api/builder/themes?name=${theme.folder}`
            );

            components.forEach((c: ThemeComponent) => {
              const catKey = c.folder.replace(/[0-9]/g, "");
              const displayName = c.folder
                .replace(/([a-z])([A-Z])/g, "$1 $2")
                .replace(/(\d)/g, " $1")
                .trim();

              bm.add(`${theme.folder}-${c.folder}`, {
                label: renderBlockLabel(displayName),
                content: c.source,
                category: `${theme.label} — ${catKey}`,
              });
            });
          } catch {}
        })
      );

      // Watch for stylesheet additions in the parent document and sync them to canvas
      observer = new MutationObserver(() => {
        syncCanvasStyles(editor);
      });
      observer.observe(document.head, {
        childList: true,
        subtree: true,
      });

      editorRef.current = editor;
      setReady(true);
    })();

    return () => {
      cancelled = true;
      if (editorRef.current) {
        editorRef.current.destroy();
        editorRef.current = null;
        if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      }
      if (observer) {
        observer.disconnect();
      }
    };
  }, [slug, debouncedSave]);

  function togglePublish() {
    setPublishedError(null);
    startPublishedTransition(async () => {
      const next = !published;
      try {
        await api(`/api/pages/${pageId}`, {
          method: "PATCH",
          body: { published: next },
        });
        setPublished(next);
      } catch (err) {
        setPublishedError(err instanceof Error ? err.message : "Gagal update publish state");
      }
    });
  }

  return (
    <div className="flex h-screen flex-col relative">
      {!ready && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-background/95 backdrop-blur-sm transition-opacity duration-300">
          <div className="flex flex-col items-center gap-4">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            <div className="flex flex-col items-center gap-1.5 text-center">
              <p className="text-sm font-semibold text-foreground">Menyiapkan Workspace Editor...</p>
              <p className="text-xs text-muted-foreground animate-pulse">Memuat template dan modul desain...</p>
            </div>
          </div>
        </div>
      )}
      {!hideHeader ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-background px-4 py-2">
          <div className="flex items-center gap-3">
            <Button asChild variant="ghost" size="sm">
              <Link href="/admin/pages">
                <ArrowLeft className="mr-1 h-4 w-4" />
                Back
              </Link>
            </Button>
            <div>
              <p className="text-sm font-semibold">Editing · /p/{slug}</p>
              <p className="text-xs text-muted-foreground">
                {ready
                  ? saveStatus || "Autosave aktif"
                  : "Loading editor..."}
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
              <span className="text-xs text-destructive">
                {publishedError}
              </span>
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
      ) : null}
      <div
        ref={containerRef}
        className="flex-1"
        style={{ minHeight: 0 }}
      />
    </div>
  );
}
