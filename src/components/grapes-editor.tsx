"use client";

import { useEffect, useRef, useState, useTransition, useCallback } from "react";
import Link from "next/link";
import { ArrowLeft, Eye, EyeOff, Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import { buildPublicPagePath } from "@/lib/public-page";
import { Button } from "@/components/ui/button";
import { AssetPicker } from "@/components/asset-picker";
import { AiChatSheet } from "@/components/ai-chat-sheet";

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
type ThemeComponent = { folder: string; source: string; preview?: string };
type AssetItem = { src: string; type?: string; name?: string };
export type GrapesEditorInstance = {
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
  getHtml: (options?: { target?: unknown }) => string;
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
  refresh?: () => void;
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
    <div style="display:flex;flex-direction:column;align-items:center;padding:4px;text-align:center;">
      <span style="display:block;font-size:11px;line-height:1.2;white-space:normal;color:#374151;">${safeName}</span>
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

function setupSidebarResize(editor: GrapesEditorInstance | null) {
  const sidebar = document.querySelector<HTMLElement>(".gjs-pn-views-container");
  const viewsPanel = document.querySelector<HTMLElement>(".gjs-pn-views");
  const canvas = document.querySelector<HTMLElement>(".gjs-cv-canvas");
  const optionsPanel = document.querySelector<HTMLElement>(".gjs-pn-options");
  if (!sidebar || !canvas) return;

  const wrapper = document.querySelector<HTMLElement>(".gjs-editor-wrapper") || sidebar.parentElement || document.body;
  if (wrapper.querySelector(".gjs-sidebar-resizer")) return;

  // Initialize layout to absolute pixel sizes matching offsetWidth
  const currentWidth = sidebar.offsetWidth;
  sidebar.style.width = `${currentWidth}px`;
  if (viewsPanel) viewsPanel.style.width = `${currentWidth}px`;
  canvas.style.right = `${currentWidth}px`;
  canvas.style.width = `calc(100% - ${currentWidth}px)`;
  if (optionsPanel) optionsPanel.style.right = `${currentWidth}px`;

  const resizer = document.createElement("div");
  resizer.className = "gjs-sidebar-resizer";
  resizer.style.position = "absolute";
  resizer.style.right = `${currentWidth - 6}px`;
  resizer.style.top = "0";
  resizer.style.bottom = "0";
  resizer.style.width = "12px";
  resizer.style.cursor = "col-resize";
  resizer.style.zIndex = "1000";
  resizer.style.backgroundColor = "transparent";
  resizer.style.display = "flex";
  resizer.style.justifyContent = "center";

  // Create a visual indicator line inside the resizer
  const visualLine = document.createElement("div");
  visualLine.style.width = "2px";
  visualLine.style.height = "100%";
  visualLine.style.backgroundColor = "transparent";
  visualLine.style.transition = "background-color 0.15s";
  resizer.appendChild(visualLine);

  resizer.addEventListener("mouseenter", () => {
    visualLine.style.backgroundColor = "hsl(var(--primary))";
  });
  resizer.addEventListener("mouseleave", () => {
    if (!isDragging) {
      visualLine.style.backgroundColor = "transparent";
    }
  });

  wrapper.appendChild(resizer);

  let isDragging = false;

  resizer.addEventListener("mousedown", (e) => {
    e.preventDefault();
    isDragging = true;
    visualLine.style.backgroundColor = "hsl(var(--primary))";
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";

    const startX = e.clientX;
    const startWidth = sidebar.offsetWidth;

    const onMouseMove = (moveEvent: MouseEvent) => {
      if (!isDragging) return;
      const deltaX = moveEvent.clientX - startX;
      let newWidth = startWidth - deltaX;

      if (newWidth < 240) newWidth = 240;
      if (newWidth > 600) newWidth = 600;

      sidebar.style.width = `${newWidth}px`;
      if (viewsPanel) viewsPanel.style.width = `${newWidth}px`;
      canvas.style.right = `${newWidth}px`;
      canvas.style.width = `calc(100% - ${newWidth}px)`;
      if (optionsPanel) optionsPanel.style.right = `${newWidth}px`;

      // Update resizer position relative to the right edge
      resizer.style.right = `${newWidth - 6}px`;

      // Refresh GrapesJS dimensions
      if (editor && typeof editor.refresh === "function") {
        editor.refresh();
      }
      window.dispatchEvent(new Event("resize"));
    };

    const onMouseUp = (upEvent: MouseEvent) => {
      isDragging = false;
      
      const rect = resizer.getBoundingClientRect();
      const isHovering = (
        upEvent.clientX >= rect.left &&
        upEvent.clientX <= rect.right &&
        upEvent.clientY >= rect.top &&
        upEvent.clientY <= rect.bottom
      );
      
      if (!isHovering) {
        visualLine.style.backgroundColor = "transparent";
      }
      
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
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
  const [showAssetPicker, setShowAssetPicker] = useState(false);
  const [aiSheetOpen, setAiSheetOpen] = useState(false);
  const assetTargetRef = useRef<ReturnType<GrapesEditorInstance["getSelected"]>>(null);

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
          assetTargetRef.current = currentEditor.getSelected();
          setShowAssetPicker(true);
        },
      });

      editor.Commands.add("custom:ai-generate", {
        run() {
          setAiSheetOpen(true);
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

      editor.Panels.addButton("options", {
        id: "ai-generate",
        label: "✨ AI",
        command: "custom:ai-generate",
        attributes: {
          title: "AI Chat Assistant",
        },
      });

      editor.on("load", () => {
        syncCanvasStyles(editor);
        setupSidebarResize(editor);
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

      const bm = editor.BlockManager;

      // Basic blocks
      const basicPreviews = {
        div: `<svg viewBox="0 0 64 48" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="4" y="4" width="56" height="40" rx="4" stroke="#6b7280" stroke-width="2" fill="none"/><line x1="16" y1="20" x2="48" y2="20" stroke="#6b7280" stroke-width="1.5" stroke-dasharray="3 3"/><line x1="16" y1="28" x2="40" y2="28" stroke="#6b7280" stroke-width="1.5" stroke-dasharray="3 3"/></svg>`,
        text: `<svg viewBox="0 0 64 48" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="4" y="4" width="56" height="40" rx="4" fill="#f3f4f6"/><line x1="12" y1="18" x2="52" y2="18" stroke="#374151" stroke-width="2.5" stroke-linecap="round"/><line x1="12" y1="26" x2="40" y2="26" stroke="#374151" stroke-width="2.5" stroke-linecap="round"/><line x1="12" y1="34" x2="46" y2="34" stroke="#9ca3af" stroke-width="2" stroke-linecap="round"/></svg>`,
        image: `<svg viewBox="0 0 64 48" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="4" y="4" width="56" height="40" rx="4" fill="#e5e7eb" stroke="#6b7280" stroke-width="1.5"/><circle cx="24" cy="20" r="6" fill="#9ca3af"/><rect x="12" y="8" width="8" height="8" rx="2" fill="#d1d5db"/></svg>`,
        button: `<svg viewBox="0 0 64 48" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="8" y="12" width="48" height="24" rx="6" fill="#3b82f6"/><text x="32" y="29" text-anchor="middle" fill="#fff" font-size="10" font-weight="bold" font-family="sans-serif">Button</text></svg>`,
        link: `<svg viewBox="0 0 64 48" fill="none" xmlns="http://www.w3.org/2000/svg"><line x1="12" y1="24" x2="52" y2="24" stroke="#3b82f6" stroke-width="2" stroke-linecap="round"/><path d="M28 16 L16 24 L28 32" stroke="#3b82f6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
      };
      bm.add("basic-div", {
        label: renderBlockLabel("Div"),
        content: "<div style='padding:20px;min-height:60px;border:1px dashed #ccc;'>Container</div>",
        category: "Basic",
        media: basicPreviews.div,
      });
      bm.add("basic-text", {
        label: renderBlockLabel("Text"),
        content: "<div class='text-element' style='padding:10px;'><p style='margin:0;font-size:16px;color:#333;'>Teks disini</p></div>",
        category: "Basic",
        media: basicPreviews.text,
      });
      bm.add("basic-image", {
        label: renderBlockLabel("Image"),
        content: '<img src="https://placehold.co/600x400/eee/999?text=Gambar" alt="Image" style="max-width:100%;height:auto;display:block;" />',
        category: "Basic",
        media: basicPreviews.image,
      });
      bm.add("basic-button", {
        label: renderBlockLabel("Button"),
        content: '<a class="btn-element" style="display:inline-block;padding:10px 24px;background:#3b82f6;color:#fff;border-radius:6px;text-decoration:none;font-size:14px;cursor:pointer;">Button</a>',
        category: "Basic",
        media: basicPreviews.button,
      });
      bm.add("basic-link", {
        label: renderBlockLabel("Link"),
        content: '<a href="#" style="color:#3b82f6;text-decoration:underline;font-size:14px;cursor:pointer;">Link text</a>',
        category: "Basic",
        media: basicPreviews.link,
      });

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
                media: c.preview
                  ? `<img src="${c.preview}" alt="${escapeHtml(displayName)}" style="display:block;width:100%;height:auto;aspect-ratio:64/48;object-fit:cover;border-radius:4px;" />`
                  : undefined,
              });
            });
          } catch {}
        })
      );

      // Close all categories via the GrapesJS API so the caret icon also updates
      try {
        const cats = (editor.BlockManager as unknown as { categories: { each: (cb: (cat: { set: (key: string, val: boolean) => void }) => void) => void } }).categories;
        if (cats) cats.each((cat) => cat.set("open", false));
      } catch {}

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

  function handleSelectAsset(src: string) {
    const editor = editorRef.current;
    if (!editor) return;
    const target = assetTargetRef.current;
    if (target) {
      target.set("src", src);
    }
    editor.AssetManager.add({ src, type: "image" });
    setShowAssetPicker(false);
    assetTargetRef.current = null;
  }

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
    <div className="flex h-full flex-col relative">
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
              <p className="text-sm font-semibold">Editing · {buildPublicPagePath(slug)}</p>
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
      <AssetPicker
        open={showAssetPicker}
        onSelect={handleSelectAsset}
        onClose={() => { setShowAssetPicker(false); assetTargetRef.current = null; }}
      />
      <AiChatSheet
        open={aiSheetOpen}
        onOpenChange={setAiSheetOpen}
        editor={editorRef.current}
      />
    </div>
  );
}
