"use client";

import { useState, useEffect } from "react";
import {
  Box,
  Code2,
  ImagePlus,
  Layers,
  Palette,
  Search,
  Settings2,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type SidebarTab = "blocks" | "layers" | "styles" | "traits";

type BuilderSidebarProps = {
  activeTab: SidebarTab;
  onTabChange: (tab: SidebarTab) => void;
  onOpenAssets: () => void;
};

const CATEGORIES = [
  { id: "all", label: "Semua" },
  { id: "basic", label: "Basic" },
  { id: "flowbite", label: "Flowbite" },
  { id: "hyperui", label: "HyperUI" },
  { id: "preline", label: "Preline" },
  { id: "meraki", label: "Meraki" },
  { id: "flowrift", label: "Flowrift" },
  { id: "tailblocks", label: "Tailblocks" },
];

export function BuilderSidebar({
  activeTab,
  onTabChange,
  onOpenAssets,
}: BuilderSidebarProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");

  // Live filter GrapesJS blocks based on search and selected category
  useEffect(() => {
    if (activeTab !== "blocks") return;

    const categoryElements = document.querySelectorAll<HTMLElement>(
      "#landing-gjs-blocks .gjs-block-category"
    );

    categoryElements.forEach((catEl) => {
      const rawTitle = (
        catEl.querySelector(".gjs-title")?.textContent || ""
      ).toLowerCase();
      const blocks = catEl.querySelectorAll<HTMLElement>(".gjs-block");
      let visibleCount = 0;

      blocks.forEach((blockEl) => {
        const blockLabel = (
          blockEl.querySelector(".gjs-block-label")?.textContent || ""
        ).toLowerCase();
        const q = searchQuery.trim().toLowerCase();

        const matchesSearch =
          !q || blockLabel.includes(q) || rawTitle.includes(q);
        const matchesCategory =
          selectedCategory === "all" ||
          rawTitle.includes(selectedCategory.toLowerCase());

        if (matchesSearch && matchesCategory) {
          blockEl.style.display = "";
          visibleCount++;
        } else {
          blockEl.style.display = "none";
        }
      });

      if (visibleCount > 0) {
        catEl.style.display = "";
      } else {
        catEl.style.display = "none";
      }
    });
  }, [searchQuery, selectedCategory, activeTab]);

  return (
    <aside className="gjs-builder-sidebar flex w-full h-full flex-col border-l border-border bg-card">
      {/* Tab Navigation Header */}
      <div className="border-b border-border bg-muted/10 p-2">
        <div
          role="tablist"
          className="grid grid-cols-4 gap-1 rounded-lg border border-border/50 bg-muted/60 p-1"
        >
          {(
            [
              ["blocks", "Blok", Box],
              ["layers", "Layer", Layers],
              ["styles", "Gaya", Palette],
              ["traits", "Atribut", Settings2],
            ] as const
          ).map(([tab, label, Icon]) => {
            const isActive = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onTabChange(tab)}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 rounded-md px-1 py-1.5 text-[10.5px] font-semibold transition-all outline-none",
                  isActive
                    ? "bg-primary text-primary-foreground shadow-xs font-bold"
                    : "text-muted-foreground hover:bg-background/60 hover:text-foreground"
                )}
              >
                <Icon className="size-3.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Panels Body */}
      <div className="min-h-0 flex-1 overflow-y-auto">
        {/* ===================== BLOCKS PANEL ===================== */}
        <div className={activeTab === "blocks" ? "block" : "hidden"}>
          <div className="space-y-2.5 border-b border-border bg-muted/20 p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2.5">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                  <Box className="size-3.5" />
                </span>
                <div>
                  <p className="text-xs font-bold text-foreground">
                    Blok Komponen
                  </p>
                  <p className="text-[11px] leading-relaxed text-muted-foreground">
                    Tarik dan letakkan komponen ke kanvas desain
                  </p>
                </div>
              </div>
            </div>

            {/* Search bar */}
            <div className="relative flex items-center">
              <Search className="pointer-events-none absolute left-2.5 size-3.5 text-muted-foreground" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari blok atau kategori..."
                className="w-full rounded-lg border border-border/70 bg-background py-1.5 pr-7 pl-8 text-xs text-foreground transition-all outline-none placeholder:text-muted-foreground/70 focus:border-primary focus:ring-1 focus:ring-primary/20"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2 rounded p-0.5 text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3" />
                </button>
              ) : null}
            </div>

            {/* Category pills */}
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5 no-scrollbar">
              {CATEGORIES.map((cat) => {
                const active = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={cn(
                      "shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-semibold transition-all",
                      active
                        ? "bg-primary text-primary-foreground shadow-2xs"
                        : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            {/* Quick Media library button */}
            <Button
              variant="outline"
              size="sm"
              className="w-full h-8 text-[11px] font-semibold"
              onClick={onOpenAssets}
            >
              <ImagePlus className="mr-1.5 size-3.5 text-primary" />
              <span>Buka Pustaka Media</span>
            </Button>
          </div>

          <div
            id="landing-gjs-blocks"
            className="gjs-builder-sidebar__mount"
          />
        </div>

        {/* ===================== LAYERS PANEL ===================== */}
        <div className={activeTab === "layers" ? "block" : "hidden"}>
          <div className="border-b border-border bg-muted/20 p-3">
            <div className="flex items-start gap-2.5">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                <Layers className="size-3.5" />
              </span>
              <div>
                <p className="text-xs font-bold text-foreground">
                  Struktur Layer
                </p>
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  Hirarki dan susunan elemen halaman
                </p>
              </div>
            </div>
          </div>
          <div
            id="landing-gjs-layers"
            className="gjs-builder-sidebar__mount"
          />
        </div>

        {/* ===================== STYLES PANEL ===================== */}
        <div className={activeTab === "styles" ? "block" : "hidden"}>
          <div className="space-y-2.5 border-b border-border bg-muted/20 p-3">
            <div className="flex items-start gap-2.5">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                <Palette className="size-3.5" />
              </span>
              <div>
                <p className="text-xs font-bold text-foreground">
                  Gaya Visual
                </p>
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  Atur warna, ukuran, tata letak, dan batas elemen
                </p>
              </div>
            </div>

            <div className="space-y-1.5 rounded-lg border border-border/70 bg-background/60 p-2.5">
              <div className="flex items-center gap-1.5 text-[10px] font-bold text-muted-foreground uppercase">
                <Code2 className="size-3 text-primary" />
                <span>CSS Selector</span>
              </div>
              <div id="landing-gjs-selectors" className="min-h-6" />
            </div>
          </div>

          <div
            id="landing-gjs-styles"
            className="gjs-builder-sidebar__mount"
          />
        </div>

        {/* ===================== TRAITS PANEL ===================== */}
        <div className={activeTab === "traits" ? "block" : "hidden"}>
          <div className="border-b border-border bg-muted/20 p-3">
            <div className="flex items-start gap-2.5">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                <Settings2 className="size-3.5" />
              </span>
              <div>
                <p className="text-xs font-bold text-foreground">
                  Pengaturan Elemen
                </p>
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  Konfigurasi atribut, link, dan properti elemen terpilih
                </p>
              </div>
            </div>
          </div>
          <div
            id="landing-gjs-traits"
            className="gjs-builder-sidebar__mount"
          />
        </div>
      </div>
    </aside>
  );
}
