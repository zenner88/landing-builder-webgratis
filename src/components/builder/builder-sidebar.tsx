"use client";

import { useState, useEffect } from "react";
import {
  Box,
  Code2,
  ImagePlus,
  Layers,
  Palette,
  Search,
  Send,
  Settings2,
  Sparkles,
  Wand2,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type SidebarTab = "blocks" | "layers" | "styles" | "traits" | "ai";

type BuilderSidebarProps = {
  activeTab: SidebarTab;
  onTabChange: (tab: SidebarTab) => void;
  onOpenAssets: () => void;
  onOpenIconPicker?: () => void;
  onOpenAiSheet?: () => void;
  onRunAiPrompt?: (prompt: string) => Promise<void> | void;
  isAiGenerating?: boolean;
};

const CATEGORIES = [
  { id: "all", label: "Semua" },
  { id: "basic", label: "Dasar" },
  { id: "flowbite", label: "Flowbite" },
  { id: "hyperui", label: "HyperUI" },
  { id: "preline", label: "Preline" },
  { id: "tailblocks", label: "Tailblocks" },
];

export function BuilderSidebar({
  activeTab,
  onTabChange,
  onOpenAssets,
  onOpenIconPicker,
  onOpenAiSheet,
  onRunAiPrompt,
  isAiGenerating = false,
}: BuilderSidebarProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [inlineAiPrompt, setInlineAiPrompt] = useState("");

  // Live filter GrapesJS blocks based on search and selected category
  useEffect(() => {
    if (activeTab !== "blocks") return;

    const categoryElements = document.querySelectorAll<HTMLElement>(
      "#storefront-gjs-blocks .gjs-block-category"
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

  const handleSendAi = () => {
    if (!inlineAiPrompt.trim()) return;
    if (onRunAiPrompt) {
      onRunAiPrompt(inlineAiPrompt);
    } else if (onOpenAiSheet) {
      onOpenAiSheet();
    }
  };

  return (
    <aside className="gjs-storefront-sidebar flex w-full h-full shrink-0 flex-col border-l border-border bg-card/95 backdrop-blur-sm transition-all">
      {/* Tab Navigation Header (5 tabs in a clean grid) */}
      <div className="border-b border-border bg-muted/10 p-2.5">
        <div
          role="tablist"
          aria-label="Sidebar Panels"
          className="gjs-storefront-sidebar__tabs grid grid-cols-5 gap-1 rounded-xl border border-border/40 bg-muted/60 p-1"
        >
          {(
            [
              ["blocks", "Blocks", Box],
              ["layers", "Layers", Layers],
              ["styles", "Styles", Palette],
              ["traits", "Traits", Settings2],
              ["ai", "AI", Sparkles],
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
                  "gjs-storefront-sidebar__tab flex flex-col items-center justify-center gap-1 rounded-lg px-1 py-2 text-[11px] font-semibold transition-all duration-150 outline-none border-0",
                  isActive
                    ? "gjs-storefront-sidebar__tab--active bg-primary text-primary-foreground shadow-xs font-bold"
                    : "text-muted-foreground hover:bg-background/50 hover:text-foreground"
                )}
              >
                <Icon
                  className={cn(
                    "size-3.5",
                    isActive ? "text-primary-foreground" : "text-muted-foreground"
                  )}
                />
                <span className={isActive ? "text-primary-foreground font-bold" : ""}>
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Panels Body */}
      <div className="min-h-0 flex-1 overflow-y-auto">
        {/* ===================== BLOCKS PANEL ===================== */}
        <div className={activeTab === "blocks" ? "block" : "hidden"}>
          <div className="gjs-storefront-sidebar__panel-intro space-y-3 border-b border-border bg-muted/20 p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2.5">
                <span className="gjs-storefront-sidebar__panel-icon flex size-7 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                  <Box className="size-3.5" />
                </span>
                <div>
                  <p className="text-xs font-bold text-foreground">
                    Pilih & Drag Elemen Block
                  </p>
                  <p className="text-[11px] leading-relaxed text-muted-foreground">
                    Tarik elemen atau block ke canvas di samping untuk menyusun halaman toko.
                  </p>
                </div>
              </div>
            </div>

            {/* Search input bar */}
            <div className="relative flex items-center">
              <Search className="pointer-events-none absolute left-2.5 size-3.5 text-muted-foreground" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari elemen / block..."
                className="w-full rounded-lg border border-border/60 bg-background/80 py-1.5 pr-7 pl-8 text-xs text-foreground transition-all outline-none placeholder:text-muted-foreground/70 focus:border-primary focus:ring-1 focus:ring-primary/20"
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

            {/* Category filter pills */}
            <div className="no-scrollbar flex items-center gap-1 overflow-x-auto pb-0.5">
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
                        ? "bg-primary text-primary-foreground shadow-2xs font-bold"
                        : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="outline"
                size="sm"
                className="w-full px-2 text-[11px] font-semibold h-8"
                onClick={onOpenAssets}
              >
                <ImagePlus className="mr-1.5 size-3.5 shrink-0 text-primary" />
                <span className="truncate">Pustaka Gambar</span>
              </Button>

              {onOpenIconPicker && (
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full px-2 text-[11px] font-semibold h-8"
                  onClick={onOpenIconPicker}
                >
                  <Sparkles className="mr-1.5 size-3.5 shrink-0 text-primary" />
                  <span className="truncate">Pilih Icon</span>
                </Button>
              )}
            </div>
          </div>

          <div
            id="storefront-gjs-blocks"
            className="gjs-storefront-sidebar__mount"
          />
        </div>

        {/* ===================== LAYERS PANEL ===================== */}
        <div className={activeTab === "layers" ? "block" : "hidden"}>
          <div className="gjs-storefront-sidebar__panel-intro border-b border-border bg-muted/20 p-3">
            <div className="flex items-start gap-2.5">
              <span className="gjs-storefront-sidebar__panel-icon flex size-7 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                <Layers className="size-3.5" />
              </span>
              <div>
                <p className="text-xs font-bold text-foreground">
                  Struktur Elemen & Layer
                </p>
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  Kelola hierarki dan urutan elemen halaman secara presisi.
                </p>
              </div>
            </div>
          </div>
          <div
            id="storefront-gjs-layers"
            className="gjs-storefront-sidebar__mount"
          />
        </div>

        {/* ===================== STYLES PANEL ===================== */}
        <div className={activeTab === "styles" ? "block" : "hidden"}>
          <div className="gjs-storefront-sidebar__panel-intro space-y-3 border-b border-border bg-muted/20 p-3">
            <div className="flex items-start gap-2.5">
              <span className="gjs-storefront-sidebar__panel-icon flex size-7 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                <Palette className="size-3.5" />
              </span>
              <div>
                <p className="text-xs font-bold text-foreground">
                  Gaya & Tampilan Visual
                </p>
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  Atur warna, ukuran, tata letak, spacing, dan border elemen pilihan.
                </p>
              </div>
            </div>

            <div className="space-y-1.5 rounded-lg border border-border/60 bg-background/60 p-2.5">
              <div className="flex items-center gap-1.5 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                <Code2 className="size-3 text-primary" />
                <span>CSS Selector</span>
              </div>
              <div id="storefront-gjs-selectors" className="min-h-7" />
            </div>
          </div>

          <div
            id="storefront-gjs-styles"
            className="gjs-storefront-sidebar__mount"
          />
        </div>

        {/* ===================== TRAITS PANEL ===================== */}
        <div className={activeTab === "traits" ? "block" : "hidden"}>
          <div className="gjs-storefront-sidebar__panel-intro border-b border-border bg-muted/20 p-3">
            <div className="flex items-start gap-2.5">
              <span className="gjs-storefront-sidebar__panel-icon flex size-7 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                <Settings2 className="size-3.5" />
              </span>
              <div>
                <p className="text-xs font-bold text-foreground">
                  Pengaturan Elemen & Atribut
                </p>
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  Ubah atribut HTML, link URL tujuan, target, dan properti elemen aktif.
                </p>
              </div>
            </div>
            {onOpenIconPicker && (
              <Button
                variant="outline"
                size="sm"
                className="w-full text-[11px] font-semibold h-8"
                onClick={onOpenIconPicker}
              >
                <Sparkles className="mr-1.5 size-3.5 shrink-0 text-primary" />
                <span>Buka Katalog Icon Lucide</span>
              </Button>
            )}
          </div>
          <div
            id="storefront-gjs-traits"
            className="gjs-storefront-sidebar__mount"
          />
        </div>

        {/* ===================== AI PANEL ===================== */}
        <div className={activeTab === "ai" ? "block" : "hidden"}>
          <div className="gjs-storefront-sidebar__panel-intro space-y-3 border-b border-border bg-muted/20 p-3">
            <div className="flex items-start gap-2.5">
              <span className="gjs-storefront-sidebar__panel-icon flex size-7 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                <Sparkles className="size-3.5" />
              </span>
              <div>
                <p className="text-xs font-bold text-foreground">
                  AI Page Builder
                </p>
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  Perintahkan AI untuk menambahkan section, menyempurnakan copy, atau mendesain landing page.
                </p>
              </div>
            </div>

            <div className="space-y-2 rounded-xl border border-border/70 bg-background p-3">
              <label className="text-[11px] font-semibold text-foreground">
                Instruksi atau Permintaan Desain
              </label>
              <textarea
                value={inlineAiPrompt}
                onChange={(e) => setInlineAiPrompt(e.target.value)}
                placeholder="Contoh: Buatkan hero section landing page produk skincare dengan tombol CTA WhatsApp..."
                rows={4}
                className="w-full resize-none rounded-lg border border-border/60 bg-muted/30 p-2.5 text-xs text-foreground outline-none placeholder:text-muted-foreground focus:border-primary focus:ring-1 focus:ring-primary/20"
              />

              <div className="flex items-center justify-between gap-2 pt-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onOpenAiSheet}
                  className="h-7 px-2 text-[11px] text-muted-foreground hover:text-foreground"
                >
                  <Wand2 className="mr-1 size-3" />
                  Buka Chat Lengkap
                </Button>

                <Button
                  size="sm"
                  disabled={!inlineAiPrompt.trim() || isAiGenerating}
                  onClick={handleSendAi}
                  className="h-7 gap-1.5 rounded-lg px-3 text-xs font-semibold"
                >
                  <Send className="size-3" />
                  <span>{isAiGenerating ? "Memproses..." : "Generate"}</span>
                </Button>
              </div>
            </div>

            {/* Quick Prompts */}
            <div className="space-y-1.5 pt-1">
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                Inspirasi Cepat:
              </p>
              {[
                "Buat Hero Section dengan Headline Menarik & CTA",
                "Buat Section Fitur & Keunggulan (3 Kolom)",
                "Buat Section Testimonial Pelanggan",
                "Buat Section FAQ Pertanyaan Umum",
              ].map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setInlineAiPrompt(item)}
                  className="w-full text-left rounded-lg border border-border/40 bg-background/60 px-2.5 py-1.5 text-[11px] text-muted-foreground hover:border-border hover:bg-muted/50 hover:text-foreground transition-all"
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
