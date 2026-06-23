"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { LayoutTemplate, Loader2, Copy, Pencil, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { api } from "@/lib/api";
import { appToast } from "@/lib/toast";

const GRADIENTS = [
  "from-violet-600 to-indigo-700",
  "from-sky-600 to-blue-700",
  "from-rose-600 to-pink-700",
  "from-emerald-600 to-teal-700",
  "from-orange-600 to-red-700",
  "from-cyan-600 to-blue-700",
];

type TemplateItem = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  thumbnail: string | null;
  updatedAt: string;
};

type Props = {
  templates: TemplateItem[];
  isSuperadmin: boolean;
};

export function TemplatesClient({ templates, isSuperadmin }: Props) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [useTarget, setUseTarget] = useState<TemplateItem | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
      </div>

      <div className="relative max-w-md">
        <Input
          placeholder="Cari template..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="bg-background border border-input focus-visible:ring-ring/20 focus-visible:border-ring transition-all text-sm h-10 rounded-md"
        />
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
              : "Superadmin dapat membuat template dari halaman yang sudah ada."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((t) => (
              <div
                key={t.id}
                className="group border border-border bg-card rounded-xl overflow-hidden hover:border-border/80 hover:shadow-sm transition-all"
              >
                <div className="aspect-video relative overflow-hidden">
                  {t.thumbnail ? (
                    <img
                      src={t.thumbnail}
                      alt={t.title}
                      className="w-full h-full object-cover"
                    />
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
                      variant="outline"
                      size="sm"
                      onClick={() => openPreview(t)}
                    >
                      <Eye className="mr-1.5 h-3.5 w-3.5" />
                      Preview
                    </Button>
                    <Button
                      size="sm"
                      className="flex-1"
                      onClick={() => openUseDialog(t)}
                    >
                      <Copy className="mr-1.5 h-3.5 w-3.5" />
                      Use Template
                    </Button>
                    {isSuperadmin && (
                      <Button
                        variant="outline"
                        size="icon"
                        title="Edit template"
                        onClick={() => router.push(`/admin/pages/${t.id}/edit`)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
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
