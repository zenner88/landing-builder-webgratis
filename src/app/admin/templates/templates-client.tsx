"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { LayoutTemplate, Loader2, Copy, Pencil, Eye, Plus, Trash2, Search, LayoutGrid, List, MoreVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { api } from "@/lib/api";
import { appToast } from "@/lib/toast";
import { confirmModal } from "@/lib/confirm-modal";
import { cn } from "@/lib/utils";

const GRADIENTS = [
  "from-violet-600 to-indigo-700",
  "from-sky-600 to-blue-700",
  "from-rose-600 to-pink-700",
  "from-emerald-600 to-teal-700",
  "from-orange-600 to-red-700",
  "from-cyan-600 to-blue-700",
];

type TemplateItem = {
  id: number;
  slug: string;
  title: string;
  description: string | null;
  thumbnail: string | null;
  updatedAt: string;
  previewHtml: string;
  previewCss: string;
};

type Props = {
  templates: TemplateItem[];
  isSuperadmin: boolean;
};

function LivePreview({
  html,
  css,
  className,
}: {
  html: string;
  css: string;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.25);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const updateScale = () => {
      const width = container.clientWidth;
      if (width > 0) {
        setScale(width / 1200);
      }
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  const srcDoc = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <style>
          body {
            margin: 0;
            padding: 0;
            overflow: hidden;
            background: transparent;
          }
          ${css}
        </style>
      </head>
      <body>
        ${html}
      </body>
    </html>
  `;

  return (
    <div
      ref={containerRef}
      className={cn("relative w-full h-full overflow-hidden select-none", className)}
      style={{ pointerEvents: "none" }}
    >
      <iframe
        srcDoc={srcDoc}
        title="Template Preview"
        className="absolute top-0 left-0 border-0 origin-top-left"
        style={{
          width: "1200px",
          height: "800px",
          transform: `scale(${scale})`,
          pointerEvents: "none",
        }}
        sandbox="allow-same-origin"
      />
    </div>
  );
}

export function TemplatesClient({ templates, isSuperadmin }: Props) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [useTarget, setUseTarget] = useState<TemplateItem | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [createTitle, setCreateTitle] = useState("");
  const [createSlug, setCreateSlug] = useState("");
  const [createSlugTouched, setCreateSlugTouched] = useState(false);
  const [createDescription, setCreateDescription] = useState("");
  const [createPending, setCreatePending] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const filtered = templates.filter((t) =>
    t.title.toLowerCase().includes(search.toLowerCase())
  );

  const openPreview = useCallback((t: TemplateItem) => {
    window.open(`/template-preview/${t.id}`, "_blank");
  }, []);

  function openUseDialog(t: TemplateItem) {
    setUseTarget(t);
    const base = slugify(t.title);
    setNewTitle(t.title);
    setNewSlug(base);
    setSlugTouched(false);
    setError(null);
  }

  async function handleUse() {
    if (!useTarget) return;
    setPending(true);
    setError(null);

    try {
      const full = await api<{ html: string }>(`/api/pages/${useTarget.id}`);
      const created = await api<{ id: string }>("/api/pages", {
        method: "POST",
        body: { title: newTitle, slug: newSlug, html: full.html },
      });

      setUseTarget(null);
      appToast.success("Template berhasil digunakan");
      router.push(`/admin/pages/${created.id}/edit`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menggunakan template");
    } finally {
      setPending(false);
    }
  }

  function openCreate() {
    setCreateTitle("");
    setCreateSlug("");
    setCreateSlugTouched(false);
    setCreateDescription("");
    setCreateError(null);
    setCreateOpen(true);
  }

  function closeCreate() {
    if (createPending) return;
    setCreateOpen(false);
  }

  async function handleCreate() {
    const title = createTitle.trim();
    const slug = (createSlugTouched ? createSlug : slugify(createTitle)).trim();
    if (!title) {
      setCreateError("Judul wajib diisi");
      return;
    }
    if (!/^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$/.test(slug)) {
      setCreateError("Slug tidak valid (huruf kecil, angka, strip)");
      return;
    }
    setCreatePending(true);
    setCreateError(null);
    try {
      const created = await api<{ id: string }>("/api/pages", {
        method: "POST",
        body: {
          title,
          slug,
          isTemplate: true,
          description: createDescription.trim() || null,
        },
      });
      appToast.success("Template berhasil dibuat");
      setCreateOpen(false);
      router.push(`/admin/pages/${created.id}/edit`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gagal membuat template";
      setCreateError(msg);
      appToast.error(msg);
    } finally {
      setCreatePending(false);
    }
  }

  async function handleDelete(t: TemplateItem) {
    const confirmed = await confirmModal(
      `Hapus template "${t.title}"? Tindakan ini tidak dapat dibatalkan.`,
      {
        title: "Hapus Template",
        confirmText: "Hapus",
        cancelText: "Batal",
        destructive: true,
      }
    );
    if (!confirmed) return;
    try {
      await api(`/api/pages/${t.id}`, { method: "DELETE" });
      appToast.success(`Template "${t.title}" dihapus`);
      router.refresh();
    } catch (err) {
      appToast.error(err instanceof Error ? err.message : "Gagal menghapus template");
    }
  }

  return (
    <div className="flex-1 space-y-6 p-6 md:p-10 max-w-6xl mx-auto w-full">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Templates
          </h1>
          <p className="text-sm text-muted-foreground">
            Mulai dari template siap pakai untuk landing page Anda.
          </p>
        </div>
        {isSuperadmin ? (
          <Button onClick={openCreate}>
            <Plus className="mr-2 h-4 w-4" />
            Buat Template
          </Button>
        ) : null}
      </div>

      <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-center justify-between bg-card p-4 rounded-lg border border-border">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Cari template..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 bg-background border border-input focus-visible:ring-ring/20 focus-visible:border-ring transition-all text-sm h-10 rounded-md"
          />
        </div>
        <div className="flex items-center gap-3">
          <div className="text-xs text-muted-foreground font-medium self-center px-1">
            {filtered.length} dari {templates.length} template
          </div>
          <div className="flex items-center gap-0.5 rounded-md border border-border bg-background p-0.5">
            <button
              type="button"
              onClick={() => setView("grid")}
              className={cn(
                "inline-flex h-7 w-7 items-center justify-center rounded transition-colors cursor-pointer",
                view === "grid"
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
              title="Tampilan kartu"
              aria-label="Tampilan kartu"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setView("list")}
              className={cn(
                "inline-flex h-7 w-7 items-center justify-center rounded transition-colors cursor-pointer",
                view === "list"
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
              title="Tampilan daftar"
              aria-label="Tampilan daftar"
            >
              <List className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="border border-dashed border-border rounded-lg p-16 text-center">
          <LayoutTemplate className="mx-auto h-10 w-10 text-muted-foreground/50 mb-3" />
          <p className="text-sm font-medium text-foreground">
            {search ? "Tidak ditemukan" : "Belum ada template"}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            {search
              ? `Tidak ada template yang cocok dengan "${search}"`
              : isSuperadmin
                ? 'Klik "Buat Template" untuk membuat template baru.'
                : "Template akan tampil di sini ketika superadmin membuatnya."}
          </p>
        </div>
      ) : view === "grid" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((t) => (
              <div
                key={t.id}
                className="group border border-border bg-card rounded-xl overflow-hidden hover:border-border/80 hover:shadow-sm transition-all"
              >
                <div
                  className={cn(
                    "aspect-video relative overflow-hidden",
                    isSuperadmin && "cursor-pointer"
                  )}
                  onClick={() => {
                    if (isSuperadmin) {
                      router.push(`/admin/pages/${t.id}/edit`);
                    }
                  }}
                >
                  {t.previewHtml && t.previewHtml.trim() !== "" ? (
                    <LivePreview html={t.previewHtml} css={t.previewCss} className="w-full h-full" />
                  ) : (
                    <div className={`w-full h-full bg-gradient-to-br ${GRADIENTS[templates.indexOf(t) % GRADIENTS.length]} flex flex-col items-center justify-center p-6 text-center`}>
                      <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center mb-3 backdrop-blur-sm">
                        <LayoutTemplate className="h-6 w-6 text-white" />
                      </div>
                      <p className="text-white/90 font-semibold text-sm leading-snug line-clamp-2">
                        {t.title}
                      </p>
                      <div className="mt-3 flex gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-white/30" />
                        <span className="w-6 h-2 rounded-full bg-white/30" />
                        <span className="w-4 h-2 rounded-full bg-white/30" />
                      </div>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
                </div>
                <div className="p-4 space-y-3">
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">{t.title}</h3>
                    {t.description && (
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-2 leading-relaxed">
                        {t.description}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      className="flex-1"
                      onClick={() => openUseDialog(t)}
                    >
                      <Copy className="mr-1.5 h-3.5 w-3.5" />
                      Use Template
                    </Button>
                    
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="outline" size="icon" className="h-9 w-9">
                          <MoreVertical className="h-4 w-4 text-muted-foreground" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-40">
                        <DropdownMenuItem onClick={() => openPreview(t)} className="flex items-center gap-2 cursor-pointer">
                          <Eye className="h-3.5 w-3.5" />
                          <span>Preview</span>
                        </DropdownMenuItem>
                        
                        {isSuperadmin && (
                          <>
                            <DropdownMenuItem
                              onClick={() => router.push(`/admin/pages/${t.id}/edit`)}
                              className="flex items-center gap-2 cursor-pointer"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              <span>Edit Template</span>
                            </DropdownMenuItem>
                            
                            <DropdownMenuSeparator />
                            
                            <DropdownMenuItem
                              onClick={() => handleDelete(t)}
                              className="flex items-center gap-2 cursor-pointer text-destructive focus:text-destructive focus:bg-destructive/10"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Hapus</span>
                            </DropdownMenuItem>
                          </>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              </div>
          ))}
        </div>
      ) : (
        <div className="border border-border bg-card rounded-lg overflow-hidden divide-y divide-border">
          {filtered.map((t) => (
            <div
              key={t.id}
              className="flex items-center gap-3 px-4 py-2.5 hover:bg-muted/30 transition-colors"
            >
              <div
                className={cn(
                  "h-10 w-16 rounded-md overflow-hidden bg-muted shrink-0 border border-border",
                  isSuperadmin && "cursor-pointer"
                )}
                onClick={() => {
                  if (isSuperadmin) {
                    router.push(`/admin/pages/${t.id}/edit`);
                  }
                }}
              >
                {t.previewHtml && t.previewHtml.trim() !== "" ? (
                  <LivePreview html={t.previewHtml} css={t.previewCss} className="w-full h-full" />
                ) : (
                  <div className={`h-full w-full bg-gradient-to-br ${GRADIENTS[templates.indexOf(t) % GRADIENTS.length]} flex items-center justify-center`}>
                    <LayoutTemplate className="h-4 w-4 text-white" />
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-foreground truncate">{t.title}</p>
                {t.description && (
                  <p className="text-xs text-muted-foreground truncate">{t.description}</p>
                )}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8 rounded-md shrink-0">
                      <MoreVertical className="h-4 w-4 text-muted-foreground" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-40">
                    <DropdownMenuItem onClick={() => openUseDialog(t)} className="flex items-center gap-2 cursor-pointer">
                      <Copy className="h-3.5 w-3.5" />
                      <span>Use Template</span>
                    </DropdownMenuItem>

                    <DropdownMenuItem onClick={() => openPreview(t)} className="flex items-center gap-2 cursor-pointer">
                      <Eye className="h-3.5 w-3.5" />
                      <span>Preview</span>
                    </DropdownMenuItem>

                    {isSuperadmin && (
                      <>
                        <DropdownMenuSeparator />
                        
                        <DropdownMenuItem
                          onClick={() => router.push(`/admin/pages/${t.id}/edit`)}
                          className="flex items-center gap-2 cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span>Edit Template</span>
                        </DropdownMenuItem>

                        <DropdownMenuItem
                          onClick={() => handleDelete(t)}
                          className="flex items-center gap-2 cursor-pointer text-destructive focus:text-destructive focus:bg-destructive/10"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Hapus</span>
                        </DropdownMenuItem>
                      </>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Use Template Dialog */}
      <Dialog
        open={!!useTarget}
        onOpenChange={(o) => { if (!o) setUseTarget(null); }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Buat dari template</DialogTitle>
            <DialogDescription>
              Buat halaman baru dari template &ldquo;{useTarget?.title}&rdquo;
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => { e.preventDefault(); handleUse(); }}
            className="space-y-4 py-2"
          >
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Judul halaman</label>
              <Input
                value={newTitle}
                onChange={(e) => {
                  setNewTitle(e.target.value);
                  if (!slugTouched) setNewSlug(slugify(e.target.value));
                }}
                placeholder="Judul halaman"
                required
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Slug</label>
              <Input
                value={slugTouched ? newSlug : slugify(newTitle)}
                onChange={(e) => {
                  setSlugTouched(true);
                  setNewSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""));
                }}
                placeholder="slug-halaman"
                required
              />
            </div>
            {error && (
              <p className="text-xs text-destructive">{error}</p>
            )}
            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setUseTarget(null)}
                disabled={pending}
              >
                Batal
              </Button>
              <Button type="submit" disabled={pending}>
                {pending ? (
                  <>
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    Membuat...
                  </>
                ) : (
                  "Buat Halaman"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Create Template Dialog (superadmin only) */}
      <Dialog open={createOpen} onOpenChange={(o) => { if (!o) closeCreate(); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Buat Template Baru</DialogTitle>
            <DialogDescription>
              Template kosong akan terbuka di editor visual. Anda bisa langsung merancang kontennya.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => { e.preventDefault(); handleCreate(); }}
            className="space-y-4 py-2"
          >
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Judul template</label>
              <Input
                value={createTitle}
                onChange={(e) => {
                  setCreateTitle(e.target.value);
                  if (!createSlugTouched) setCreateSlug(slugify(e.target.value));
                }}
                placeholder="Contoh: Promo Spesial"
                required
                disabled={createPending}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Slug</label>
              <Input
                value={createSlugTouched ? createSlug : slugify(createTitle)}
                onChange={(e) => {
                  setCreateSlugTouched(true);
                  setCreateSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""));
                }}
                placeholder="template-promo-spesial"
                required
                disabled={createPending}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Deskripsi (opsional)</label>
              <Textarea
                value={createDescription}
                onChange={(e) => setCreateDescription(e.target.value)}
                placeholder="Jelaskan kegunaan template ini..."
                rows={3}
                disabled={createPending}
              />
            </div>
            {createError ? (
              <p className="text-xs text-destructive">{createError}</p>
            ) : null}
            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={closeCreate}
                disabled={createPending}
              >
                Batal
              </Button>
              <Button type="submit" disabled={createPending}>
                {createPending ? (
                  <>
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    Membuat...
                  </>
                ) : (
                  "Buat & Edit"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}
