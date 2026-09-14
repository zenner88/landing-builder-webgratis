"use client";

import { useState, useMemo, useEffect } from "react";
import {
  Search,
  X,
  Sparkles,
  Check,
  ChevronDown,
  Layers,
  Palette,
} from "lucide-react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  ALL_LUCIDE_ICONS,
  OFFICIAL_CATEGORIES,
  getLucideComponent,
} from "@/lib/lucide-icon-registry";

export type IconPickerDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelectIcon: (
    iconName: string,
    options?: { size: number; color: string; strokeWidth: number }
  ) => void;
  currentIcon?: string;
  currentSize?: number;
  currentColor?: string;
};

type ColorMode = "theme" | "default" | "muted" | "custom";

const SIZE_PRESETS = [16, 20, 24, 32, 48, 64];
const PAGE_SIZE = 120;

export function IconPickerDialog({
  open,
  onOpenChange,
  onSelectIcon,
  currentIcon = "sparkles",
  currentSize = 24,
  currentColor = "var(--primary, #2563eb)",
}: IconPickerDialogProps) {
  const colorOptions: Array<{ id: ColorMode; label: string }> = [
    { id: "theme", label: "Tema Primary" },
    { id: "default", label: "Warna Teks" },
    { id: "muted", label: "Muted" },
    { id: "custom", label: "Custom" },
  ];

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedIcon, setSelectedIcon] = useState<string>(currentIcon);
  const [colorMode, setColorMode] = useState<ColorMode>(() => {
    if (currentColor === "var(--primary, #2563eb)") return "theme";
    if (currentColor === "currentColor") return "default";
    if (currentColor.includes("muted")) return "muted";
    return "custom";
  });
  const [customColor, setCustomColor] = useState<string>(
    currentColor.startsWith("#") ? currentColor : "#2563eb"
  );
  const [selectedSize, setSelectedSize] = useState<number>(currentSize);
  const [displayLimit, setDisplayLimit] = useState(PAGE_SIZE);

  const selectedColor = useMemo(() => {
    if (colorMode === "theme") return "var(--primary, #2563eb)";
    if (colorMode === "default") return "currentColor";
    if (colorMode === "muted") return "var(--muted-foreground, #64748b)";
    return customColor || "#2563eb";
  }, [colorMode, customColor]);

  useEffect(() => {
    setDisplayLimit(PAGE_SIZE);
  }, [search, selectedCategory]);

  useEffect(() => {
    if (open) {
      if (currentIcon) setSelectedIcon(currentIcon);
      if (currentSize) setSelectedSize(currentSize);
      if (currentColor) {
        if (currentColor === "var(--primary, #2563eb)") {
          setColorMode("theme");
        } else if (currentColor === "currentColor") {
          setColorMode("default");
        } else if (currentColor.includes("muted")) {
          setColorMode("muted");
        } else {
          setColorMode("custom");
          if (currentColor.startsWith("#")) setCustomColor(currentColor);
        }
      }
    }
  }, [open, currentIcon, currentSize, currentColor]);

  const filteredIcons = useMemo(() => {
    const q = search.trim().toLowerCase();

    return ALL_LUCIDE_ICONS.filter((item) => {
      if (selectedCategory !== "all") {
        if (!item.categories.includes(selectedCategory)) {
          return false;
        }
      }
      if (!q) return true;
      return item.name.includes(q) || item.pascalName.toLowerCase().includes(q);
    });
  }, [search, selectedCategory]);

  const visibleIcons = useMemo(() => {
    return filteredIcons.slice(0, displayLimit);
  }, [filteredIcons, displayLimit]);

  const handleApply = () => {
    onSelectIcon(selectedIcon, {
      size: Number(selectedSize) || 24,
      color: selectedColor,
      strokeWidth: 2,
    });
    onOpenChange(false);
  };

  const selectedCategoryLabel = useMemo(() => {
    if (selectedCategory === "all") return "Semua Icon";
    const found = OFFICIAL_CATEGORIES.find((c) => c.id === selectedCategory);
    return found ? found.label : selectedCategory;
  }, [selectedCategory]);

  const PreviewComponent = getLucideComponent(selectedIcon);

  const colorPickerValue = useMemo(() => {
    if (customColor.startsWith("#")) {
      if (customColor.length === 7) return customColor;
      if (customColor.length === 4) {
        return `#${customColor[1]}${customColor[1]}${customColor[2]}${customColor[2]}${customColor[3]}${customColor[3]}`;
      }
    }
    return "#2563eb";
  }, [customColor]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="flex h-[660px] max-w-4xl flex-col gap-0 overflow-hidden rounded-2xl border p-0 shadow-2xl sm:max-w-4xl"
      >
        {/* Dialog Header */}
        <DialogHeader className="shrink-0 border-b bg-muted/20 px-6 py-3.5">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
                <Sparkles className="size-4.5" />
              </div>
              <div>
                <DialogTitle className="text-base font-bold">
                  Pilih Lucide Icon
                </DialogTitle>
                <DialogDescription className="sr-only">
                  Pilih icon vector resmi dari Lucide
                </DialogDescription>
              </div>
            </div>

            {/* Right Side: Quick Search & Close Button */}
            <div className="flex items-center gap-2">
              <div className="relative w-64">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari icon (misal: star, check, phone)..."
                  className="h-9 w-full rounded-xl border border-input bg-background pr-8 pl-9 text-xs text-foreground outline-none placeholder:text-muted-foreground/60 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20"
                  autoComplete="off"
                  spellCheck={false}
                />
                {search.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="absolute top-1/2 right-2.5 flex size-4 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    title="Hapus pencarian"
                  >
                    <X className="size-3" />
                  </button>
                )}
              </div>

              <DialogClose asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="size-8 rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  title="Tutup dialog"
                >
                  <X className="size-4" />
                  <span className="sr-only">Tutup dialog</span>
                </Button>
              </DialogClose>
            </div>
          </div>
        </DialogHeader>

        {/* Dialog Body */}
        <div className="flex min-h-0 flex-1 divide-x overflow-hidden">
          {/* Left Column: Categories List */}
          <aside className="flex w-56 shrink-0 flex-col bg-muted/15">
            <div className="flex items-center justify-between border-b p-3 text-xs font-bold text-foreground">
              <div className="flex items-center gap-1.5">
                <Layers className="size-3.5 text-primary" />
                <span>Kategori</span>
              </div>
              <span className="text-[10px] font-normal text-muted-foreground">
                {OFFICIAL_CATEGORIES.length}
              </span>
            </div>

            <div className="scrollbar-thin flex-1 space-y-0.5 overflow-y-auto p-2">
              <button
                type="button"
                onClick={() => setSelectedCategory("all")}
                className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition-colors ${
                  selectedCategory === "all"
                    ? "bg-primary font-semibold text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                }`}
              >
                <span>Semua Icon</span>
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[10px] ${
                    selectedCategory === "all"
                      ? "bg-primary-foreground/20 text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {ALL_LUCIDE_ICONS.length}
                </span>
              </button>

              {OFFICIAL_CATEGORIES.map((cat) => {
                const isActive = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition-colors ${
                      isActive
                        ? "bg-primary font-semibold text-primary-foreground shadow-xs"
                        : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                    }`}
                  >
                    <span className="truncate pr-2">{cat.label}</span>
                    <span
                      className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] ${
                        isActive
                          ? "bg-primary-foreground/20 text-primary-foreground"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {cat.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Right Column: Icon Grid */}
          <main className="flex min-w-0 flex-1 flex-col space-y-3 overflow-hidden bg-background p-4">
            <div className="flex shrink-0 items-center justify-between text-xs text-muted-foreground">
              <div className="flex items-center gap-2">
                <span className="font-bold text-foreground">
                  {selectedCategoryLabel}
                </span>
                {search && (
                  <span>
                    • Hasil pencarian &quot;{search}&quot;
                  </span>
                )}
              </div>

              {filteredIcons.length > 0 && (
                <span className="text-[11px]">
                  Menampilkan {visibleIcons.length} dari {filteredIcons.length}
                </span>
              )}
            </div>

            {/* Scrollable Icon Grid */}
            <div className="flex-1 overflow-y-auto rounded-xl border bg-muted/10 p-2">
              {visibleIcons.length > 0 ? (
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-7">
                  {visibleIcons.map((item) => {
                    const isSelected = selectedIcon === item.name;
                    const IconComponent = getLucideComponent(item.name);
                    return (
                      <button
                        key={item.name}
                        type="button"
                        onClick={() => setSelectedIcon(item.name)}
                        className={`flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border p-2.5 text-center transition-all ${
                          isSelected
                            ? "scale-[1.02] border-primary bg-primary/10 text-primary shadow-xs ring-2 ring-primary/20"
                            : "border-border/60 bg-card text-foreground hover:bg-muted/70"
                        }`}
                        title={item.pascalName}
                      >
                        <div className="flex size-7 items-center justify-center">
                          <IconComponent
                            size={20}
                            color={
                              isSelected
                                ? "var(--primary, #2563eb)"
                                : "currentColor"
                            }
                            strokeWidth={2}
                          />
                        </div>
                        <span className="w-full truncate text-[10px] font-medium leading-tight opacity-80">
                          {item.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-2 p-8 text-center text-xs text-muted-foreground">
                  <p className="font-semibold text-foreground">
                    Tidak ada icon yang sesuai
                  </p>
                  <p>
                    Coba ganti kata kunci pencarian atau pilih kategori lain.
                  </p>
                </div>
              )}
            </div>

            {/* Load More Button */}
            {filteredIcons.length > visibleIcons.length && (
              <div className="flex shrink-0 justify-center pt-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setDisplayLimit((prev) => prev + PAGE_SIZE)}
                  className="h-7 gap-1 text-[11px]"
                >
                  <ChevronDown className="size-3" />
                  Muat Lebih Banyak ({filteredIcons.length - visibleIcons.length} tersisa)
                </Button>
              </div>
            )}
          </main>
        </div>

        {/* Tier 1: Customization Bar */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-4 border-t bg-muted/10 px-6 py-2.5 text-xs">
          {/* Color Options */}
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-1 text-[11px] font-semibold text-muted-foreground">
              <Palette className="size-3.5" />
              Warna:
            </label>

            <div className="flex items-center gap-1">
              {colorOptions.map((opt) => {
                const isActive = colorMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setColorMode(opt.id)}
                    className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      isActive
                        ? "border-primary bg-primary text-primary-foreground shadow-xs"
                        : "border-border/70 bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}

              {colorMode === "custom" && (
                <div className="ml-1 flex h-8 items-center gap-1 rounded-lg border border-border/70 bg-background px-1.5 py-0.5">
                  <input
                    type="color"
                    value={colorPickerValue}
                    onChange={(e) => setCustomColor(e.target.value)}
                    className="size-5 shrink-0 cursor-pointer rounded border-0 bg-transparent p-0"
                    title="Buka Color Picker"
                  />
                  <input
                    type="text"
                    value={customColor}
                    onChange={(e) => setCustomColor(e.target.value)}
                    placeholder="#2563eb"
                    className="w-20 truncate border-0 bg-transparent px-1 text-[11px] text-foreground outline-none"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Size Configuration */}
          <div className="flex items-center gap-2">
            <label className="text-[11px] font-semibold text-muted-foreground">
              Ukuran:
            </label>

            <div className="flex items-center gap-1">
              <input
                type="number"
                min={8}
                max={128}
                value={selectedSize}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (!isNaN(val)) setSelectedSize(val);
                }}
                className="h-8 w-14 rounded-lg border border-border/70 bg-background px-1.5 text-center text-xs text-foreground outline-none focus:border-primary"
              />
              <span className="text-[10px] text-muted-foreground">px</span>
            </div>

            <div className="flex items-center gap-1">
              {SIZE_PRESETS.map((sz) => {
                const isSizeActive = selectedSize === sz;
                return (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setSelectedSize(sz)}
                    className={`flex size-7 cursor-pointer items-center justify-center rounded-md border text-[10px] font-semibold transition-colors ${
                      isSizeActive
                        ? "border-primary bg-primary text-primary-foreground shadow-xs"
                        : "border-border/70 bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
                    }`}
                  >
                    {sz}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Tier 2: Dialog Footer */}
        <div className="flex shrink-0 items-center justify-between gap-4 border-t border-border bg-muted/20 px-6 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-border/80 bg-card p-1.5 shadow-xs">
              <PreviewComponent
                size={Math.min(24, Math.max(16, selectedSize))}
                color={selectedColor}
                strokeWidth={2}
              />
            </div>
            <div className="min-w-0">
              <div className="truncate text-xs font-bold text-foreground">
                {selectedIcon}
              </div>
              <div className="truncate text-[10px] text-muted-foreground">
                {selectedSize}px •{" "}
                {colorMode === "theme"
                  ? "Tema Primary"
                  : colorMode === "default"
                  ? "Warna Teks"
                  : colorMode === "muted"
                  ? "Muted"
                  : customColor}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="h-9 rounded-lg border-border px-4 text-xs font-medium transition hover:bg-muted"
            >
              Batal
            </Button>
            <Button
              type="button"
              onClick={handleApply}
              className="h-9 gap-1.5 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground shadow-sm transition hover:bg-primary/90"
            >
              <Check className="size-4" />
              Terapkan Icon
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
