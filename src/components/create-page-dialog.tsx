"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Globe, AlertCircle, Loader2, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

const SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$/;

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

export function CreatePageDialog({ triggerClassName }: { triggerClassName?: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const effectiveSlug = slugTouched ? slug : slugify(title);
  const slugValid = SLUG_PATTERN.test(effectiveSlug);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError("Title wajib diisi");
      return;
    }
    if (!slugValid) {
      setError("Slug tidak valid. Gunakan huruf kecil, angka, dan tanda hubung (-).");
      return;
    }

    setPending(true);
    try {
      const res = await fetch("/api/pages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: title.trim(), slug: effectiveSlug }),
      });

      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error ?? "Gagal membuat page");
        setPending(false);
        return;
      }

      const data = (await res.json()) as { id: string };
      setOpen(false);
      router.push(`/admin/pages/${data.id}/edit`);
    } catch {
      setError("Network error");
      setPending(false);
    }
  }

  function handleOpenChange(isOpen: boolean) {
    setOpen(isOpen);
    if (!isOpen) {
      // Reset form state on close
      setTitle("");
      setSlug("");
      setSlugTouched(false);
      setError(null);
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button className={triggerClassName}>
          <Plus className="mr-2 h-4 w-4" /> New page
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-zinc-950 dark:text-white">Buat Landing Page Baru</DialogTitle>
          <DialogDescription className="text-xs text-zinc-500">
            Masukkan judul halaman dan slug rute. Halaman visual dapat didesain setelah ini.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="space-y-2">
            <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300" htmlFor="modal-title">
              Judul Halaman
            </label>
            <Input
              id="modal-title"
              name="title"
              placeholder="e.g. Promo Lebaran 2026"
              className="bg-white/50 dark:bg-zinc-950/50 border-zinc-200 focus-visible:ring-violet-600 focus-visible:border-violet-600 transition-all text-sm h-9"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              disabled={pending}
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300" htmlFor="modal-slug">
              Kustomisasi Slug URL
            </label>
            <Input
              id="modal-slug"
              name="slug"
              placeholder="e.g. promo-lebaran-2026"
              className="bg-white/50 dark:bg-zinc-950/50 border-zinc-200 focus-visible:ring-violet-600 focus-visible:border-violet-600 transition-all font-mono text-sm h-9"
              value={effectiveSlug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(slugify(e.target.value));
              }}
              required
              disabled={pending}
            />
          </div>

          {/* Premium URL Preview Card */}
          <div className="rounded-lg bg-zinc-50 dark:bg-zinc-950 p-3 border border-zinc-200/50 dark:border-zinc-800 space-y-1">
            <span className="text-[9px] uppercase font-bold tracking-wider text-zinc-400 dark:text-zinc-500 block">Preview URL Publik</span>
            <div className="flex items-center gap-1.5 text-xs font-mono text-zinc-600 dark:text-zinc-400 break-all select-all">
              <Globe className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
              <span>/p/</span>
              <span className="text-violet-600 dark:text-violet-400 font-bold">{effectiveSlug || "..."}</span>
            </div>
          </div>

          {error ? (
            <div className="flex items-center gap-2 rounded-lg bg-destructive/10 p-3 text-xs text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <p className="font-medium">{error}</p>
            </div>
          ) : null}

          <DialogFooter className="gap-2 sm:gap-0 pt-2 border-t border-zinc-100 dark:border-zinc-800">
            <Button
              type="button"
              variant="ghost"
              onClick={() => handleOpenChange(false)}
              disabled={pending}
              className="text-xs h-9"
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={pending || !slugValid || !title.trim()}
              className="bg-violet-600 hover:bg-violet-700 text-white shadow-md shadow-violet-600/10 text-xs h-9"
            >
              {pending ? (
                <>
                  <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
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
  );
}
