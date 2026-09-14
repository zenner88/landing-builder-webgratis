"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  ExternalLink,
  ImagePlus,
  Loader2,
  Maximize2,
  Minimize2,
  Monitor,
  Redo2,
  Settings,
  Smartphone,
  Sparkles,
  Tablet,
  Undo2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { buildPublicPageHref, buildPublicPageLabel } from "@/lib/public-page";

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
  onOpenAssets: () => void;
  onOpenAi: () => void;
  onOpenSettings: () => void;
  saveStatus: string;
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
  onOpenAssets,
  onOpenAi,
  onOpenSettings,
  saveStatus,
  published,
  publishedPending,
  onTogglePublish,
  isFullscreen,
  onToggleFullscreen,
}: BuilderToolbarProps) {
  const publicHref = buildPublicPageHref(page.slug, page.domain?.host);
  const publicLabel = buildPublicPageLabel(page.slug, page.domain?.host);

  return (
    <div className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-border bg-card/95 px-3 shadow-xs backdrop-blur-md">
      {/* Left: Back, Title, Slug, Save Status */}
      <div className="flex min-w-0 items-center gap-2.5">
        <Button
          asChild
          variant="ghost"
          size="icon"
          className="size-7 shrink-0 rounded-lg text-muted-foreground hover:text-foreground"
          title="Kembali ke daftar halaman"
        >
          <Link href="/admin/pages">
            <ArrowLeft className="size-4" />
          </Link>
        </Button>

        <div className="hidden h-4 w-px bg-border/80 sm:block" />

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className="max-w-[120px] truncate text-xs font-bold text-foreground sm:max-w-[200px]"
              title={page.title}
            >
              {page.title}
            </span>
            <span
              className={cn(
                "hidden rounded-full px-2 py-0.5 text-[10px] font-semibold md:inline-block",
                published
                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                  : "bg-muted text-muted-foreground"
              )}
            >
              {published ? "Live" : "Draft"}
            </span>
          </div>
          <p
            className="hidden text-[10px] text-muted-foreground font-mono truncate sm:block"
            title={publicLabel}
          >
            {publicLabel}
          </p>
        </div>

        {/* Save Status pill */}
        <span
          className={cn(
            "hidden text-[11px] font-medium lg:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md",
            saveStatus.toLowerCase().includes("fail") || saveStatus.toLowerCase().includes("gagal")
              ? "text-destructive bg-destructive/10"
              : saveStatus.toLowerCase().includes("sav") || saveStatus.toLowerCase().includes("simpan")
              ? "text-primary bg-primary/10"
              : "text-muted-foreground bg-muted/50"
          )}
        >
          <span className="size-1.5 rounded-full bg-current animate-pulse" />
          {saveStatus || "Autosave aktif"}
        </span>
      </div>

      {/* Center: Device Switcher, Undo, Redo */}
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
                    ? "bg-background text-primary shadow-xs font-bold"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon className="size-3.5" />
              </button>
            );
          })}
        </div>

        <div className="mx-0.5 h-4 w-px bg-border/80" />

        {/* Undo / Redo */}
        <div className="flex items-center gap-0.5">
          <Button
            variant="ghost"
            size="icon"
            className="size-7 rounded-lg text-muted-foreground hover:text-foreground"
            title="Urungkan (Undo)"
            onClick={onUndo}
          >
            <Undo2 className="size-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="size-7 rounded-lg text-muted-foreground hover:text-foreground"
            title="Ulangi (Redo)"
            onClick={onRedo}
          >
            <Redo2 className="size-3.5" />
          </Button>
        </div>
      </div>

      {/* Right: Actions (Assets, AI, Settings, View, Publish, Fullscreen) */}
      <div className="flex items-center gap-1.5">
        <Button
          variant="ghost"
          size="sm"
          onClick={onOpenAssets}
          className="h-7 gap-1.5 px-2 text-xs text-muted-foreground hover:text-foreground"
          title="Pustaka Media / Upload Gambar"
        >
          <ImagePlus className="size-3.5 text-primary" />
          <span className="hidden md:inline">Aset</span>
        </Button>

        <Button
          variant="ghost"
          size="sm"
          onClick={onOpenAi}
          className="h-7 gap-1.5 px-2 text-xs font-semibold text-primary hover:bg-primary/10"
          title="AI Assistant"
        >
          <Sparkles className="size-3.5" />
          <span className="hidden md:inline">AI</span>
        </Button>

        <Button
          variant="ghost"
          size="icon"
          className="size-7 rounded-lg text-muted-foreground hover:text-foreground"
          title="Pengaturan Halaman (Meta Pixel, Slug, Domain)"
          onClick={onOpenSettings}
        >
          <Settings className="size-3.5" />
        </Button>

        {published ? (
          <Button
            asChild
            variant="ghost"
            size="icon"
            className="size-7 rounded-lg text-muted-foreground hover:text-foreground"
            title="Buka Halaman Publik"
          >
            <a href={publicHref} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="size-3.5" />
            </a>
          </Button>
        ) : null}

        <Button
          type="button"
          size="sm"
          variant={published ? "outline" : "default"}
          onClick={onTogglePublish}
          disabled={publishedPending}
          className="h-7 gap-1.5 px-2.5 text-xs font-semibold"
        >
          {publishedPending ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : published ? (
            <EyeOff className="size-3.5" />
          ) : (
            <Eye className="size-3.5" />
          )}
          <span>{published ? "Tarik Publikasi" : "Publikasikan"}</span>
        </Button>

        <Button
          variant="ghost"
          size="icon"
          className="size-7 rounded-lg text-muted-foreground hover:text-foreground hidden sm:flex"
          title={isFullscreen ? "Keluar Layar Penuh" : "Layar Penuh"}
          onClick={onToggleFullscreen}
        >
          {isFullscreen ? (
            <Minimize2 className="size-3.5" />
          ) : (
            <Maximize2 className="size-3.5" />
          )}
        </Button>
      </div>
    </div>
  );
}
