"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Code2,
  ExternalLink,
  Eye,
  EyeOff,
  Globe,
  ImagePlus,
  LayoutTemplate,
  Loader2,
  Maximize2,
  Minimize2,
  Monitor,
  Moon,
  Redo2,
  Send,
  Settings,
  Smartphone,
  Sun,
  Tablet,
  Undo2,
} from "lucide-react";
import { useTheme } from "next-themes";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { buildPublicPageHref } from "@/lib/public-page";

export type DeviceType = "desktop" | "tablet" | "mobile";

type BuilderToolbarProps = {
  page: {
    id: number;
    title: string;
    slug: string;
    published: boolean;
    domain?: { host: string } | null;
  };
  device: DeviceType;
  onSelectDevice: (device: DeviceType) => void;
  onUndo: () => void;
  onRedo: () => void;
  onOpenTemplates?: () => void;
  onOpenEditDetails?: () => void;
  onOpenAssets: () => void;
  onSaveDraft?: () => Promise<void> | void;
  isSavingDraft?: boolean;
  onToggleCodeView?: () => void;
  isCodeView?: boolean;
  preview?: boolean;
  onTogglePreview?: () => void;
  published: boolean;
  publishedPending: boolean;
  onTogglePublish: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
};

export function BuilderToolbar({
  page,
  device,
  onSelectDevice,
  onUndo,
  onRedo,
  onOpenTemplates,
  onOpenEditDetails,
  onOpenAssets,
  onSaveDraft,
  isSavingDraft = false,
  onToggleCodeView,
  isCodeView = false,
  preview = false,
  onTogglePreview,
  published,
  publishedPending,
  onTogglePublish,
  isFullscreen,
  onToggleFullscreen,
}: BuilderToolbarProps) {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const currentIsDark = resolvedTheme === "dark" || theme === "dark";

  const publicHref = buildPublicPageHref(page.slug, page.domain?.host);

  const handleToggleTheme = () => {
    const next = currentIsDark ? "light" : "dark";
    setTheme(next);
    if (typeof document !== "undefined") {
      if (next === "dark") {
        document.documentElement.classList.add("dark");
        document.documentElement.classList.remove("light");
      } else {
        document.documentElement.classList.remove("dark");
        document.documentElement.classList.add("light");
      }
    }
  };

  return (
    <div className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-border bg-card/95 px-3 shadow-2xs backdrop-blur-md">
      {/* Left: Back Arrow & Page Title */}
      <div className="flex min-w-0 items-center gap-2">
        <Button
          asChild
          variant="ghost"
          size="icon"
          className="size-7 shrink-0 rounded-xl text-muted-foreground hover:text-foreground"
          title="Kembali ke daftar halaman"
        >
          <Link href="/admin/pages">
            <ArrowLeft className="size-4" />
          </Link>
        </Button>
        <span
          className="max-w-[140px] truncate text-xs font-bold text-foreground sm:max-w-[200px]"
          title={page.title}
        >
          {page.title || "Demo Landing Page"}
        </span>
      </div>

      {/* Center: Device Switcher, Theme Toggle, Separator, Undo/Redo */}
      <div className="flex items-center gap-2">
        {/* Device Switcher */}
        <div className="flex items-center rounded-lg border border-border/70 bg-muted/60 p-0.5">
          {(
            [
              ["desktop", Monitor, "Desktop"],
              ["tablet", Tablet, "Tablet (768px)"],
              ["mobile", Smartphone, "Mobile (375px)"],
            ] as const
          ).map(([id, Icon, label]) => {
            const active = device === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectDevice(id as DeviceType)}
                title={label}
                className={cn(
                  "flex size-7 cursor-pointer items-center justify-center rounded-md text-xs transition-all",
                  active
                    ? "bg-background text-emerald-600 shadow-2xs font-bold dark:text-emerald-400"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon className="size-3.5" />
              </button>
            );
          })}
        </div>

        {/* Theme Toggle (Sun / Moon) */}
        <Button
          variant="ghost"
          size="icon"
          onClick={handleToggleTheme}
          title={currentIsDark ? "Beralih ke mode terang" : "Beralih ke mode gelap"}
          className="relative size-7 shrink-0 rounded-xl border border-transparent p-0 hover:bg-muted"
        >
          <Sun className="size-4 scale-100 rotate-0 text-foreground/80 transition-all dark:scale-0 dark:-rotate-90" />
          <Moon className="absolute size-4 scale-0 rotate-90 text-foreground/80 transition-all dark:scale-100 dark:rotate-0" />
        </Button>

        <div className="mx-0.5 h-4 w-px bg-border/80" />

        {/* Undo & Redo */}
        <div className="flex items-center gap-0.5">
          <Button
            variant="ghost"
            size="icon"
            className="size-7 rounded-xl text-muted-foreground hover:text-foreground"
            title="Urungkan (Undo)"
            onClick={onUndo}
          >
            <Undo2 className="size-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="size-7 rounded-xl text-muted-foreground hover:text-foreground"
            title="Ulangi (Redo)"
            onClick={onRedo}
          >
            <Redo2 className="size-3.5" />
          </Button>
        </div>
      </div>

      {/* Right: Template, Tema & Desain, SEO & Meta, Asset Library, Simpan Draft, Code, Preview, Link, Fullscreen, Publish */}
      <div className="flex items-center gap-1">
        {onOpenTemplates && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onOpenTemplates}
            className="h-7 gap-1.5 px-2 text-xs text-muted-foreground hover:text-foreground"
            title="Template Pilihan"
          >
            <LayoutTemplate className="size-3.5" />
            <span className="hidden md:inline">Template</span>
          </Button>
        )}

        {onOpenEditDetails && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onOpenEditDetails}
            className="h-7 gap-1.5 px-2 text-xs text-muted-foreground hover:text-foreground"
            title="Edit Detail Halaman"
          >
            <Settings className="size-3.5" />
            <span className="hidden lg:inline">Edit Detail</span>
          </Button>
        )}

        <Button
          variant="ghost"
          size="sm"
          onClick={onOpenAssets}
          className="h-7 gap-1.5 px-2 text-xs text-muted-foreground hover:text-foreground"
          title="Asset Library"
        >
          <ImagePlus className="size-3.5" />
          <span className="hidden xl:inline">Asset Library</span>
        </Button>

        {onSaveDraft && (
          <Button
            variant="ghost"
            size="sm"
            disabled={isSavingDraft}
            onClick={onSaveDraft}
            className="h-7 gap-1.5 px-2 text-xs text-muted-foreground hover:text-foreground"
            title="Simpan Draft"
          >
            {isSavingDraft ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Check className="size-3.5" />
            )}
            <span className="hidden xl:inline">
              {isSavingDraft ? "Menyimpan..." : "Simpan Draft"}
            </span>
          </Button>
        )}

        <div className="mx-0.5 h-4 w-px bg-border/80" />

        {onToggleCodeView && (
          <Button
            variant={isCodeView ? "secondary" : "ghost"}
            size="sm"
            title={isCodeView ? "Mode Visual" : "Mode Teks / Kode"}
            onClick={onToggleCodeView}
            className={cn(
              "h-7 gap-1.5 px-2 text-xs",
              isCodeView
                ? "bg-primary font-semibold text-primary-foreground shadow-2xs hover:bg-primary/90 hover:text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Code2 className="size-3.5" />
            <span className="hidden md:inline">Mode Teks / Kode</span>
          </Button>
        )}

        {onTogglePreview && (
          <Button
            variant={preview ? "secondary" : "ghost"}
            size="icon"
            title={preview ? "Tutup Pratinjau" : "Mode Pratinjau"}
            onClick={onTogglePreview}
            className="size-7 rounded-lg"
          >
            {preview ? (
              <EyeOff className="size-3.5 text-emerald-600" />
            ) : (
              <Eye className="size-3.5" />
            )}
          </Button>
        )}

        {published ? (
          <Button
            asChild
            variant="ghost"
            size="icon"
            title="Buka Halaman Publik"
            className="size-7 rounded-lg text-muted-foreground hover:text-foreground"
          >
            <a href={publicHref} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="size-3.5" />
            </a>
          </Button>
        ) : null}

        <Button
          variant="ghost"
          size="icon"
          title={isFullscreen ? "Keluar Layar Penuh" : "Layar Penuh"}
          onClick={onToggleFullscreen}
          className="size-7 rounded-xl text-muted-foreground hover:text-foreground hidden sm:flex"
        >
          {isFullscreen ? (
            <Minimize2 className="size-3.5" />
          ) : (
            <Maximize2 className="size-3.5" />
          )}
        </Button>

        {/* Publish Button with Emerald to Blue gradient */}
        <Button
          size="sm"
          disabled={publishedPending}
          onClick={onTogglePublish}
          className="ml-1 h-7 gap-1.5 rounded-xl border-0 bg-gradient-to-r from-emerald-600 to-blue-600 px-3 text-xs font-medium text-white shadow-xs hover:opacity-95"
        >
          {publishedPending ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <Send className="size-3.5" />
          )}
          <span>{published ? "Tarik Publikasi" : "Publish ke Storefront"}</span>
        </Button>
      </div>
    </div>
  );
}
