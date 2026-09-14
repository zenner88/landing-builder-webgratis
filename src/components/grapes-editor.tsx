"use client";

import {
  useEffect,
  useRef,
  useState,
  useTransition,
  useCallback,
} from "react";
import { useTheme } from "next-themes";
import "grapesjs/dist/css/grapes.min.css";
import "@/components/builder/grapes-builder.css";

import { cn } from "@/lib/utils";
import { api } from "@/lib/api";
import { appToast } from "@/lib/toast";
import { AssetPicker } from "@/components/asset-picker";
import { AiChatSheet } from "@/components/ai-chat-sheet";
import { EditPageDialog } from "@/app/admin/pages/edit-page-dialog";
import { HtmlCodeDialog } from "@/components/builder/html-code-dialog";
import {
  setupCustomCodePlugin,
  CUSTOM_CODE_TYPE,
} from "@/components/builder/grapes-custom-code";
import { IconPickerDialog } from "@/components/icon-picker-dialog";
import { getLucideSvg } from "@/lib/lucide-icon-registry";
import {
  setupLucideIconPlugin,
  LUCIDE_ICON_TYPE,
} from "@/components/builder/grapes-lucide-icon";
import {
  setupYouTubeVideoPlugin,
  YOUTUBE_VIDEO_TYPE,
} from "@/components/builder/grapes-youtube-video";
import {
  setupSpacerDividerPlugin,
  SPACER_TYPE,
  DIVIDER_TYPE,
} from "@/components/builder/grapes-spacer-divider";
import {
  BuilderToolbar,
  type DeviceType,
} from "@/components/builder/builder-toolbar";
import {
  BuilderSidebar,
  type SidebarTab,
} from "@/components/builder/builder-sidebar";
import { createColorFieldEnhancer } from "@/components/builder/builder-editor-color-fields";

const THEMES = [
  { folder: "flowbite", label: "Flowbite" },
  { folder: "hyperui", label: "HyperUI" },
  { folder: "preline", label: "Preline" },
  { folder: "meraki-light", label: "Meraki Light" },
  { folder: "flowrift", label: "Flowrift" },
  { folder: "tailblocks", label: "Tailblocks" },
];

const CANVAS_STYLE_COPY_ATTR = "data-canvas-style-copy";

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
        content: string | Record<string, unknown>;
        category: string;
        media?: string;
      }
    ) => void;
    categories?: {
      each: (cb: (cat: { set: (key: string, val: boolean) => void }) => void) => void;
    };
  };
  Canvas: { getDocument: () => Document | null };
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
  getSelected: () => any;
  getWrapper: () => any;
  select: (component: any) => void;
  getStyle: () => unknown;
  on: (event: string, callback: (...args: unknown[]) => void) => void;
  runCommand: (
    id: string,
    options?: {
      target?: unknown;
      types?: string[];
    }
  ) => void;
  setComponents: (value: string | unknown) => void;
  setStyle: (value: string | unknown) => void;
  setDevice: (device: string) => void;
  refresh?: () => void;
  trigger: (event: string, ...args: unknown[]) => void;
};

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
  hideHeader?: boolean;
  pageData?: PageData;
  domains?: DomainOption[];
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

function blockMedia(type: string) {
  switch (type) {
    case "container":
      return `<div class="gjs-storefront-block-preview"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="3" stroke-dasharray="3 3"/></svg></div>`;
    case "text":
      return `<div class="gjs-storefront-block-preview"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="16" y2="12"/><line x1="4" y1="18" x2="18" y2="18"/></svg></div>`;
    case "image":
      return `<div class="gjs-storefront-block-preview"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg></div>`;
    case "button":
      return `<div class="gjs-storefront-block-preview"><div style="padding: 4px 10px; background: var(--primary); color: var(--primary-foreground); border-radius: 4px; font-size: 8px; font-weight: 800; letter-spacing: 0.05em;">TOMBOL</div></div>`;
    case "link":
      return `<div class="gjs-storefront-block-preview"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg></div>`;
    case "html":
      return `<div class="gjs-storefront-block-preview"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg></div>`;
    case "spacer":
      return `<div class="gjs-storefront-block-preview"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m7 8 5-5 5 5"/><path d="m7 16 5 5 5-5"/><line x1="12" y1="3" x2="12" y2="21"/></svg></div>`;
    case "divider":
      return `<div class="gjs-storefront-block-preview"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="12" x2="21" y2="12"/></svg></div>`;
    case "video":
      return `<div class="gjs-storefront-block-preview" style="background: #0f172a; color: #fff; padding: 4px; display: flex; flex-direction: column; align-items: center; justify-content: center;"><div style="width: 18px; height: 18px; border-radius: 50%; background: #ef4444; display: flex; align-items: center; justify-content: center;"><div style="width: 0; height: 0; border-top: 4px solid transparent; border-bottom: 4px solid transparent; border-left: 6px solid #ffffff; margin-left: 1px;"></div></div></div>`;
    case "icon":
      return `<div class="gjs-storefront-block-preview"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg></div>`;
    case "layout-1":
    case "layout-2":
    case "layout-3":
    case "layout-4":
      return `<div class="gjs-storefront-block-preview" style="padding: 4px;"><div style="display:flex; gap:2px; width:100%; height:100%;">${
        type === "layout-1"
          ? '<div style="flex:1; border:1px solid #cbd5e1; background:#fff; border-radius:3px;"></div>'
          : ""
      }${
        type === "layout-2"
          ? '<div style="flex:1; border:1px solid #cbd5e1; background:#fff; border-radius:3px;"></div><div style="flex:1; border:1px solid #cbd5e1; background:#fff; border-radius:3px;"></div>'
          : ""
      }${
        type === "layout-3"
          ? '<div style="flex:1; border:1px solid #cbd5e1; background:#fff; border-radius:3px;"></div><div style="flex:1; border:1px solid #cbd5e1; background:#fff; border-radius:3px;"></div><div style="flex:1; border:1px solid #cbd5e1; background:#fff; border-radius:3px;"></div>'
          : ""
      }${
        type === "layout-4"
          ? '<div style="flex:1; border:1px solid #cbd5e1; background:#fff; border-radius:3px;"></div><div style="flex:1; border:1px solid #cbd5e1; background:#fff; border-radius:3px;"></div><div style="flex:1; border:1px solid #cbd5e1; background:#fff; border-radius:3px;"></div><div style="flex:1; border:1px solid #cbd5e1; background:#fff; border-radius:3px;"></div>'
          : ""
      }</div></div>`;
    default:
      return `<div class="gjs-storefront-block-preview"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="3"/></svg></div>`;
  }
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

  // Copy link tags, excluding GrapesJS internal UI stylesheets
  document.head
    .querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')
    .forEach((node) => {
      if (
        node.href.includes("grapes.min.css") ||
        node.href.includes("grapes-builder")
      ) {
        return;
      }
      const link = canvasDocument.createElement("link");
      link.rel = "stylesheet";
      link.href = node.href;
      link.setAttribute(CANVAS_STYLE_COPY_ATTR, "true");
      canvasDocument.head.appendChild(link);
    });

  // Ensure persistent clean scrollbar styling inside canvas document
  let canvasScrollStyle = canvasDocument.head.querySelector<HTMLStyleElement>(
    "#storefront-canvas-scrollbar"
  );
  if (!canvasScrollStyle) {
    canvasScrollStyle = canvasDocument.createElement("style");
    canvasScrollStyle.id = "storefront-canvas-scrollbar";
    canvasScrollStyle.textContent = `
      html {
        scrollbar-gutter: stable;
        scrollbar-width: thin;
        scrollbar-color: rgba(100, 116, 139, 0.5) rgba(0, 0, 0, 0.05);
      }
      ::-webkit-scrollbar {
        width: 10px;
        height: 10px;
      }
      ::-webkit-scrollbar-track {
        background: rgba(0, 0, 0, 0.05);
        border-radius: 9999px;
      }
      ::-webkit-scrollbar-thumb {
        background: rgba(100, 116, 139, 0.5);
        border-radius: 9999px;
        border: 2px solid transparent;
        background-clip: content-box;
      }
      ::-webkit-scrollbar-thumb:hover {
        background: rgba(100, 116, 139, 0.8);
        border: 2px solid transparent;
        background-clip: content-box;
      }
      body {
        scrollbar-width: thin;
        scrollbar-color: rgba(100, 116, 139, 0.5) rgba(0, 0, 0, 0.05);
      }
      [data-component-type="spacer"] {
        outline: 1px dashed rgba(148, 163, 184, 0.4);
        outline-offset: -1px;
      }
      [data-component-type="spacer"]:hover {
        background-color: rgba(148, 163, 184, 0.08);
        outline-color: rgba(59, 130, 246, 0.6);
      }
      [data-component-type="container"] {
        min-height: 60px;
        box-sizing: border-box;
      }
      [data-component-type="container"]:empty::before {
        content: "Tarik elemen ke sini";
        display: flex;
        min-height: 48px;
        align-items: center;
        justify-content: center;
        color: #94a3b8;
        font-size: 12px;
        font-family: inherit;
        letter-spacing: 0.02em;
        pointer-events: none;
      }
      [data-component-type="lucide-icon"] svg,
      [data-lucide] svg {
        pointer-events: none;
      }
    `;
    canvasDocument.head.appendChild(canvasScrollStyle);
  }

  // Ensure all lucide icon elements have their SVG rendered (matching nexomarket)
  canvasDocument
    .querySelectorAll<HTMLElement>("[data-lucide]")
    .forEach((el) => {
      if (!el.querySelector("svg")) {
        const iconName = el.getAttribute("data-lucide") || "sparkles";
        const iconSize = el.getAttribute("data-icon-size") || "24";
        const iconColor =
          el.getAttribute("data-icon-color") ||
          el.style.color ||
          "currentColor";
        el.innerHTML = getLucideSvg(iconName, {
          size: iconSize,
          color: iconColor,
        });
      }
    });
}

export default function GrapesEditor({
  pageId,
  slug,
  pageData,
  domains = [],
}: Props) {
  const canvasContainerRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<GrapesEditorInstance | null>(null);
  const [ready, setReady] = useState(false);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { resolvedTheme, theme } = useTheme();
  const isDark = resolvedTheme === "dark" || theme === "dark";

  // Page Info & Status state
  const [pageInfo, setPageInfo] = useState<PageData>(
    pageData || {
      id: pageId,
      slug,
      title: "Landing Page",
      published: false,
      metaPixelId: null,
      domainId: null,
      domain: null,
    }
  );
  const [published, setPublished] = useState<boolean>(
    pageData?.published ?? false
  );
  const [publishedPending, startPublishedTransition] = useTransition();
  const [saveStatus, setSaveStatus] = useState<string>("");

  // Editor controls state
  const [device, setDevice] = useState<DeviceType>("desktop");
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>("blocks");
  const [sidebarWidth, setSidebarWidth] = useState<number>(352);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [preview, setPreview] = useState(false);

  // Modal dialog states
  const [showAssetPicker, setShowAssetPicker] = useState(false);
  const [aiSheetOpen, setAiSheetOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [codeModalOpen, setCodeModalOpen] = useState(false);
  const [codeModalTarget, setCodeModalTarget] = useState<any>(null);
  const [iconPickerOpen, setIconPickerOpen] = useState(false);
  const [iconPickerTarget, setIconPickerTarget] = useState<any>(null);
  const assetTargetRef =
    useRef<ReturnType<GrapesEditorInstance["getSelected"]>>(null);

  // Fetch page info fallback if not passed directly
  useEffect(() => {
    if (!pageData) {
      api<PageData | null>(`/api/pages/${pageId}`)
        .then((data) => {
          if (data) {
            setPageInfo(data);
            setPublished(data.published);
          }
        })
        .catch(() => {});
    }
  }, [pageId, pageData]);

  // Fullscreen change listener
  useEffect(() => {
    const handler = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", handler);
    return () => document.removeEventListener("fullscreenchange", handler);
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }, []);

  // Saving logic
  const save = useCallback(async () => {
    const editor = editorRef.current;
    if (!editor) return;
    setSaveStatus("Menyimpan...");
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
      setSaveStatus("Tersimpan");
      setTimeout(() => setSaveStatus(""), 3000);
    } catch {
      setSaveStatus("Gagal menyimpan");
      setTimeout(() => setSaveStatus(""), 3000);
    }
  }, [slug]);

  const debouncedSave = useCallback(() => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(save, 800);
  }, [save]);

  const handleOpenIconPicker = useCallback(() => {
    const editor = editorRef.current;
    if (editor) {
      const selected = editor.getSelected();
      if (
        selected &&
        (selected.get("type") === LUCIDE_ICON_TYPE ||
          selected.getAttributes?.()["data-lucide"])
      ) {
        setIconPickerTarget(selected);
      } else {
        setIconPickerTarget(null);
      }
    }
    setIconPickerOpen(true);
  }, []);

  // GrapesJS Initialization
  useEffect(() => {
    if (!canvasContainerRef.current || editorRef.current) return;

    let cancelled = false;
    let observer: MutationObserver | null = null;

    (async () => {
      const grapesjs = (await import("grapesjs")).default;
      if (cancelled || !canvasContainerRef.current) return;

      const existingAssets = await api<{ data?: AssetItem[] }>(
        "/api/assets?pageSize=96"
      )
        .then((data) => data.data ?? [])
        .catch(() => [] as AssetItem[]);

      const editor = grapesjs.init({
        container: canvasContainerRef.current,
        height: "100%",
        storageManager: false,
        undoManager: { trackSelection: true },
        avoidInlineStyle: false,
        // Disable default legacy panels
        panels: { defaults: [] },
        // Mount managers to storefront IDs matching grapes-builder.css
        blockManager: { appendTo: "#storefront-gjs-blocks" },
        layerManager: { appendTo: "#storefront-gjs-layers" },
        selectorManager: {
          appendTo: "#storefront-gjs-selectors",
          componentFirst: true,
        },
        styleManager: { appendTo: "#storefront-gjs-styles" },
        traitManager: { appendTo: "#storefront-gjs-traits" },
        deviceManager: {
          devices: [
            { id: "desktop", name: "Desktop", width: "" },
            { id: "tablet", name: "Tablet", width: "768px", widthMedia: "992px" },
            { id: "mobile", name: "Mobile", width: "375px", widthMedia: "480px" },
          ],
        },
        assetManager: {
          assets: existingAssets,
          upload: "/api/assets",
          uploadName: "files",
          autoAdd: true,
          multiUpload: true,
          showUrlInput: true,
        },
        canvasCss: `
          html {
            scrollbar-gutter: stable;
            scrollbar-width: thin;
            scrollbar-color: rgba(100, 116, 139, 0.5) rgba(0, 0, 0, 0.05);
          }
          ::-webkit-scrollbar {
            width: 10px;
            height: 10px;
          }
          ::-webkit-scrollbar-track {
            background: rgba(0, 0, 0, 0.05);
            border-radius: 9999px;
          }
          ::-webkit-scrollbar-thumb {
            background: rgba(100, 116, 139, 0.5);
            border-radius: 9999px;
            border: 2px solid transparent;
            background-clip: content-box;
          }
          ::-webkit-scrollbar-thumb:hover {
            background: rgba(100, 116, 139, 0.8);
            border: 2px solid transparent;
            background-clip: content-box;
          }
          body {
            scrollbar-width: thin;
            scrollbar-color: rgba(100, 116, 139, 0.5) rgba(0, 0, 0, 0.05);
          }
          [data-component-type="spacer"] {
            outline: 1px dashed rgba(148, 163, 184, 0.4);
            outline-offset: -1px;
          }
          [data-component-type="spacer"]:hover {
            background-color: rgba(148, 163, 184, 0.08);
            outline-color: rgba(59, 130, 246, 0.6);
          }
          [data-component-type="container"] {
            min-height: 60px;
            box-sizing: border-box;
          }
          [data-component-type="container"]:empty::before {
            content: "Tarik elemen ke sini";
            display: flex;
            min-height: 48px;
            align-items: center;
            justify-content: center;
            color: #94a3b8;
            font-size: 12px;
            font-family: inherit;
            letter-spacing: 0.02em;
            pointer-events: none;
          }
          [data-component-type="lucide-icon"] svg,
          [data-lucide] svg {
            pointer-events: none;
          }
        `,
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

      editor.on("load", () => {
        syncCanvasStyles(editor);
        editor.setDevice("desktop");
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

      // Load saved page layout
      try {
        const data = await api<Record<string, unknown>>(
          `/api/builder/grapesjs?slug=${slug}`
        );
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

      // Autosave listeners
      editor.on("update", debouncedSave);
      editor.on("component:add", debouncedSave);
      editor.on("component:remove", debouncedSave);
      editor.on("component:update", debouncedSave);

      // Auto-hydrate lucide icon if added without rendered SVG
      editor.on("component:add", (component: any) => {
        if (
          component?.get?.("type") === LUCIDE_ICON_TYPE ||
          component?.getAttributes?.()["data-lucide"]
        ) {
          const attrs = component.getAttributes();
          const iconName = attrs["data-lucide"] || "sparkles";
          const size = parseInt(attrs["data-icon-size"] || "24", 10);
          const color = attrs["data-icon-color"] || "var(--c-primary, #059669)";
          if (!component.components().length) {
            component.components(getLucideSvg(iconName, { size, color }));
          }
        }
      });

      // Setup plugins and component types before registering blocks
      setupCustomCodePlugin(editor, {
        onOpenModal: (component) => {
          setCodeModalTarget(component);
          setCodeModalOpen(true);
        },
      });
      setupSpacerDividerPlugin(editor);
      setupYouTubeVideoPlugin(editor);
      setupLucideIconPlugin(editor, {
        onOpenPicker: (component) => {
          setIconPickerTarget(component);
          setIconPickerOpen(true);
        },
      });

      const bm = editor.BlockManager;

      // Basic block components
      bm.add("basic-div", {
        label: "Div Container",
        category: "Basic",
        media: blockMedia("container"),
        content: {
          type: "default",
          tagName: "div",
          name: "Div Container",
          droppable: true,
          editable: false,
          attributes: {
            "data-component-type": "container",
          },
          style: {
            padding: "24px",
            "min-height": "72px",
            border: "1px dashed #cbd5e1",
            "border-radius": "6px",
            "box-sizing": "border-box",
          },
        },
      });
      bm.add("basic-text", {
        label: "Teks Paragraf",
        content:
          "<div class='text-element' style='padding:8px;'><p style='margin:0;font-size:16px;color:#1e293b;'>Masukkan teks Anda di sini...</p></div>",
        category: "Basic",
        media: blockMedia("text"),
      });
      bm.add("basic-image", {
        label: "Gambar",
        content:
          '<img src="https://placehold.co/600x400/f1f5f9/94a3b8?text=Gambar" alt="Image" style="max-width:100%;height:auto;display:block;border-radius:8px;" />',
        category: "Basic",
        media: blockMedia("image"),
      });
      bm.add("basic-button", {
        label: "Tombol Aksi",
        content:
          '<a class="btn-element" style="display:inline-block;padding:12px 28px;background:#0f172a;color:#ffffff;border-radius:8px;text-decoration:none;font-size:14px;font-weight:600;cursor:pointer;">Klik Di Sini</a>',
        category: "Basic",
        media: blockMedia("button"),
      });
      bm.add("basic-link", {
        label: "Tautan Link",
        content:
          '<a href="#" style="color:#0f172a;text-decoration:underline;font-size:14px;cursor:pointer;">Tautan Halaman</a>',
        category: "Basic",
        media: blockMedia("link"),
      });
      bm.add("basic-html", {
        label: "HTML",
        content: { type: CUSTOM_CODE_TYPE },
        category: "Basic",
        media: blockMedia("html"),
      });
      bm.add("basic-spacer", {
        label: "Spacer",
        content: { type: SPACER_TYPE },
        category: "Basic",
        media: blockMedia("spacer"),
      });
      bm.add("basic-divider", {
        label: "Divider",
        content: { type: DIVIDER_TYPE },
        category: "Basic",
        media: blockMedia("divider"),
      });
      bm.add("basic-video", {
        label: "Video YouTube",
        content: { type: YOUTUBE_VIDEO_TYPE },
        category: "Basic",
        media: blockMedia("video"),
      });
      bm.add("basic-icon", {
        label: "Lucide Icon",
        category: "Basic",
        media: blockMedia("icon"),
        content: {
          tagName: "span",
          type: LUCIDE_ICON_TYPE,
          attributes: {
            "data-component-type": "lucide-icon",
            "data-lucide": "sparkles",
            "data-icon-size": "24",
            "data-icon-color": "var(--c-primary, #059669)",
          },
          components: getLucideSvg("sparkles", {
            size: 24,
            color: "var(--c-primary, #059669)",
          }),
          style: {
            display: "inline-flex",
            "align-items": "center",
            "justify-content": "center",
            width: "24px",
            height: "24px",
          },
        },
      });

      // Layout Grid (1, 2, 3, 4 Kolom)
      [1, 2, 3, 4].forEach((columns) => {
        const children = Array.from({ length: columns }, (_, idx) => ({
          type: "default",
          tagName: "div",
          name: `Kolom ${idx + 1}`,
          droppable: true,
          editable: false,
          attributes: {
            "data-component-type": "container",
          },
          style: {
            "min-height": "72px",
            border: "1px dashed #cbd5e1",
            "border-radius": "6px",
            padding: "16px",
            "box-sizing": "border-box",
          },
        }));

        bm.add(`layout-${columns}`, {
          label: `${columns} Kolom`,
          category: "Layout",
          media: blockMedia(`layout-${columns}`),
          content: {
            type: "default",
            tagName: "div",
            name: `Grid ${columns} Kolom`,
            droppable: true,
            style: {
              display: "grid",
              "grid-template-columns": `repeat(${columns}, minmax(0, 1fr))`,
              gap: "16px",
              padding: "16px",
              "min-height": "88px",
              "box-sizing": "border-box",
              width: "100%",
            },
            components: children,
          },
        });
      });

      // Load theme components in parallel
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
                label: displayName,
                content: c.source,
                category: `${theme.label} — ${catKey}`,
                media: c.preview
                  ? `<div class="gjs-storefront-block-preview" style="padding: 2px;"><img src="${c.preview}" alt="${escapeHtml(displayName)}" style="display:block;width:100%;height:100%;object-fit:cover;border-radius:4px;" /></div>`
                  : blockMedia("container"),
              });
            });
          } catch {}
        })
      );

      // Close all categories initially for a clean list
      try {
        const cats = bm.categories;
        if (cats) cats.each((cat) => cat.set("open", false));
      } catch {}

      // Watch for style tags addition in document head and sync to canvas
      observer = new MutationObserver(() => {
        syncCanvasStyles(editor);
      });
      observer.observe(document.head, {
        childList: true,
        subtree: true,
      });

      // Setup color and trait fields enhancer to prevent Spectrum popups in the void
      const enhanceColorFields = createColorFieldEnhancer(
        editor,
        debouncedSave
      );
      editor.on("component:selected", () => {
        enhanceColorFields();
        setTimeout(enhanceColorFields, 30);
        setTimeout(enhanceColorFields, 150);
      });
      editor.on("styleManager:change", debouncedSave);
      editor.on("style:property:update", debouncedSave);
      setTimeout(() => {
        enhanceColorFields();
      }, 100);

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

  // Enhance color & trait fields whenever switching tabs
  useEffect(() => {
    if (
      (sidebarTab === "styles" || sidebarTab === "traits") &&
      editorRef.current
    ) {
      const enhance = createColorFieldEnhancer(
        editorRef.current,
        debouncedSave
      );
      enhance();
      const t1 = setTimeout(enhance, 50);
      const t2 = setTimeout(enhance, 200);
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
      };
    }
  }, [sidebarTab, debouncedSave]);

  // Device switching handler
  const handleSelectDevice = useCallback((newDevice: DeviceType) => {
    setDevice(newDevice);
    const editor = editorRef.current;
    if (!editor) return;
    editor.setDevice(newDevice);
  }, []);

  // Undo / Redo handlers
  const handleUndo = useCallback(() => {
    editorRef.current?.runCommand("core:undo");
  }, []);

  const handleRedo = useCallback(() => {
    editorRef.current?.runCommand("core:redo");
  }, []);

  // Preview toggle handler
  const handleTogglePreview = useCallback(() => {
    const editor = editorRef.current;
    if (!editor) return;
    const next = !preview;
    setPreview(next);
    editor.runCommand("core:preview");
  }, [preview]);

  // Media Asset Picker Selection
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

  // Publish / Unpublish handler
  function handleTogglePublish() {
    startPublishedTransition(async () => {
      const next = !published;
      try {
        await api(`/api/pages/${pageId}`, {
          method: "PATCH",
          body: { published: next },
        });
        setPublished(next);
        setPageInfo((prev) => ({ ...prev, published: next }));
        appToast.success(
          next ? "Halaman dipublikasikan!" : "Publikasi ditarik (Draft)"
        );
      } catch (err) {
        appToast.error(
          err instanceof Error
            ? err.message
            : "Gagal memperbarui status publikasi"
        );
      }
    });
  }

  // Resizable sidebar logic
  const handleResizeMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = sidebarWidth;

    const onMouseMove = (moveEvent: MouseEvent) => {
      const deltaX = moveEvent.clientX - startX;
      let newWidth = startWidth - deltaX;
      if (newWidth < 260) newWidth = 260;
      if (newWidth > 540) newWidth = 540;
      setSidebarWidth(newWidth);
      if (editorRef.current?.refresh) {
        editorRef.current.refresh();
      }
    };

    const onMouseUp = () => {
      document.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseup", onMouseUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };

    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    document.addEventListener("mousemove", onMouseMove);
    document.addEventListener("mouseup", onMouseUp);
  }, [sidebarWidth]);

  return (
    <div
      className={cn(
        "gjs-storefront-editor flex h-full w-full flex-col overflow-hidden bg-background text-foreground",
        isDark && "dark"
      )}
    >
      {/* Loading Overlay */}
      {!ready && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-background/95 backdrop-blur-xs transition-opacity">
          <div className="flex flex-col items-center gap-4 text-center">
            <div className="size-9 animate-spin rounded-full border-3 border-emerald-600 border-t-transparent" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-foreground">
                Menyiapkan Editor...
              </p>
              <p className="text-xs text-muted-foreground animate-pulse">
                Memuat modul dan komponen desain
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Top Unified Toolbar matching Nexomarket */}
      <BuilderToolbar
        page={pageInfo}
        device={device}
        onSelectDevice={handleSelectDevice}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onOpenEditDetails={() => setIsSettingsOpen(true)}
        onOpenAssets={() => setShowAssetPicker(true)}
        onSaveDraft={save}
        isSavingDraft={saveStatus === "Menyimpan..."}
        preview={preview}
        onTogglePreview={handleTogglePreview}
        published={published}
        publishedPending={publishedPending}
        onTogglePublish={handleTogglePublish}
        isFullscreen={isFullscreen}
        onToggleFullscreen={handleToggleFullscreen}
      />

      {/* Main Workspace: Canvas + Sidebar */}
      <div className="flex min-h-0 flex-1 relative overflow-hidden">
        {/* Canvas Area */}
        <div className="relative min-w-0 flex-1 bg-muted/40 h-full overflow-hidden">
          <div
            ref={canvasContainerRef}
            className="w-full h-full"
            style={{ minHeight: 0 }}
          />
        </div>

        {/* Resizer Handle */}
        {!preview && (
          <div
            onMouseDown={handleResizeMouseDown}
            onDoubleClick={() => setSidebarWidth(352)}
            className="group relative z-10 w-1.5 shrink-0 cursor-col-resize bg-border/40 hover:bg-emerald-600/40 transition-colors"
            title="Geser untuk mengatur lebar sidebar (klik ganda untuk reset)"
          >
            <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-0.5 group-hover:bg-emerald-600 transition-colors" />
          </div>
        )}

        {/* Sidebar Tabs Area */}
        {!preview && (
          <div
            style={{ width: `${sidebarWidth}px` }}
            className="shrink-0 h-full overflow-hidden"
          >
            <BuilderSidebar
              activeTab={sidebarTab}
              onTabChange={setSidebarTab}
              onOpenAssets={() => setShowAssetPicker(true)}
              onOpenIconPicker={handleOpenIconPicker}
              onOpenAiSheet={() => setAiSheetOpen(true)}
            />
          </div>
        )}
      </div>

      {/* Modal Dialogs */}
      <AssetPicker
        open={showAssetPicker}
        onSelect={handleSelectAsset}
        onClose={() => {
          setShowAssetPicker(false);
          assetTargetRef.current = null;
        }}
      />

      <AiChatSheet
        open={aiSheetOpen}
        onOpenChange={setAiSheetOpen}
        editor={editorRef.current}
      />

      <EditPageDialog
        page={pageInfo}
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        domains={domains}
      />

      <HtmlCodeDialog
        open={codeModalOpen}
        onOpenChange={(open) => {
          setCodeModalOpen(open);
          if (!open) setCodeModalTarget(null);
        }}
        initialCode={codeModalTarget?.get?.("content") || ""}
        onSave={(newCode) => {
          if (codeModalTarget) {
            codeModalTarget.set("content", newCode);
            debouncedSave();
          }
          setCodeModalOpen(false);
          setCodeModalTarget(null);
        }}
      />

      <IconPickerDialog
        open={iconPickerOpen}
        onOpenChange={(open) => {
          setIconPickerOpen(open);
          if (!open) setIconPickerTarget(null);
        }}
        currentIcon={
          iconPickerTarget?.getAttributes?.()["data-lucide"] || "sparkles"
        }
        currentSize={parseInt(
          iconPickerTarget?.getAttributes?.()["data-icon-size"] || "24",
          10
        )}
        currentColor={
          iconPickerTarget?.getAttributes?.()["data-icon-color"] ||
          "var(--c-primary, #059669)"
        }
        onSelectIcon={(iconName, options) => {
          const editor = editorRef.current;
          const size = options?.size || 24;
          const color = options?.color || "var(--c-primary, #059669)";

          if (iconPickerTarget) {
            iconPickerTarget.addAttributes({
              "data-lucide": iconName,
              "data-icon-size": String(size),
              "data-icon-color": color,
            });
            iconPickerTarget.components(getLucideSvg(iconName, { size, color }));
            iconPickerTarget.addStyle({
              width: `${size}px`,
              height: `${size}px`,
              display: "inline-flex",
              "align-items": "center",
              "justify-content": "center",
            });
            editor?.trigger?.("component:update", iconPickerTarget);
            debouncedSave();
          } else if (editor) {
            const selected = editor.getSelected();
            const target = selected || editor.getWrapper();
            if (target) {
              const added = target.append({
                tagName: "span",
                type: LUCIDE_ICON_TYPE,
                attributes: {
                  "data-component-type": "lucide-icon",
                  "data-lucide": iconName,
                  "data-icon-size": String(size),
                  "data-icon-color": color,
                },
                components: getLucideSvg(iconName, { size, color }),
                style: {
                  display: "inline-flex",
                  "align-items": "center",
                  "justify-content": "center",
                  width: `${size}px`,
                  height: `${size}px`,
                },
              });
              const newComp = Array.isArray(added) ? added[0] : added;
              if (newComp) {
                editor.select(newComp);
                editor.trigger("component:update", newComp);
                debouncedSave();
              }
            }
          }
          setIconPickerOpen(false);
          setIconPickerTarget(null);
        }}
      />
    </div>
  );
}
