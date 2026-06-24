"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Globe, AlertCircle, Loader2, Plus } from "lucide-react";

import { api } from "@/lib/api";
import { buildPublicPageLabel } from "@/lib/public-page";
import { appToast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type DomainOption = {
  id: number;
  host: string;
};

interface CreatePageDialogProps {
  domains?: DomainOption[];
}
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
const META_PIXEL_ID_PATTERN = /^\d+$/;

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

export function CreatePageDialog({ domains = [] }: CreatePageDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [metaPixelId, setMetaPixelId] = useState("");
  const [domainId, setDomainId] = useState<number | null>(null);
  const [slugTouched, setSlugTouched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const effectiveSlug = slugTouched ? slug : slugify(title);
  const slugValid = SLUG_PATTERN.test(effectiveSlug);
  const metaPixelIdValid = !metaPixelId.trim() || META_PIXEL_ID_PATTERN.test(metaPixelId.trim());
  const selectedDomain = domains.find((item) => item.id === domainId) ?? null;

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
    if (!metaPixelIdValid) {
      setError("Meta Pixel ID tidak valid. Isi angka Pixel ID saja.");
      return;
    }

    setPending(true);
    try {
      const data = await api<{ id: string }>("/api/pages", {
        method: "POST",
        body: {
          title: title.trim(),
          slug: effectiveSlug,
          domainId,
          metaPixelId: metaPixelId.trim() || null,
        },
      });
      appToast.success("Halaman berhasil dibuat");
      setOpen(false);
      router.push(`/admin/pages/${data.id}/edit`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gagal membuat page";
      setError(msg);
      appToast.error(msg);
      setPending(false);
    }
  }

  function handleOpenChange(isOpen: boolean) {
    setOpen(isOpen);
    if (!isOpen) {
      setTitle("");
      setSlug("");
      setMetaPixelId("");
      setDomainId(null);
      setSlugTouched(false);
      setError(null);
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="mr-2 h-4 w-4" /> New page
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md p-6">
        <DialogHeader className="space-y-1.5">
          <DialogTitle className="text-base font-semibold text-foreground">Buat Landing Page Baru</DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            Masukkan judul halaman dan slug rute. Halaman visual dapat didesain setelah ini.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="space-y-2">
            <label className="text-xs font-medium text-foreground" htmlFor="modal-title">
              Judul Halaman
            </label>
            <Input
              id="modal-title"
              name="title"
              placeholder="e.g. Promo Lebaran 2026"
              className="bg-background border border-input focus-visible:ring-ring/20 focus-visible:border-ring transition-all text-sm h-9 rounded-md"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              disabled={pending}
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-foreground" htmlFor="modal-slug">
              Kustomisasi Slug URL
            </label>
            <Input
              id="modal-slug"
              name="slug"
              placeholder="e.g. promo-lebaran-2026"
              className="bg-background border border-input focus-visible:ring-ring/20 focus-visible:border-ring transition-all font-mono text-sm h-9 rounded-md"
              value={effectiveSlug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(slugify(e.target.value));
              }}
              required
              disabled={pending}
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-foreground" htmlFor="modal-domain">
              Domain Penargetan
            </label>
            <Select
              value={domainId === null ? "global" : String(domainId)}
              onValueChange={(val) => setDomainId(val === "global" ? null : Number(val))}
              disabled={pending}
            >
              <SelectTrigger className="bg-background border border-input text-sm h-9 rounded-md">
                <SelectValue placeholder="Pilih domain..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="global">Tidak terpengaruh domain (Global)</SelectItem>
                {domains.map((d) => (
                  <SelectItem key={d.id} value={String(d.id)}>
                    {d.host}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-foreground" htmlFor="modal-meta-pixel-id">
              Meta Pixel ID
            </label>
            <Input
              id="modal-meta-pixel-id"
              name="metaPixelId"
              inputMode="numeric"
              placeholder="e.g. 123456789012345"
              className="bg-background border border-input focus-visible:ring-ring/20 focus-visible:border-ring transition-all font-mono text-sm h-9 rounded-md"
              value={metaPixelId}
              onChange={(e) => setMetaPixelId(e.target.value)}
              disabled={pending}
            />
            <p className="text-[11px] text-muted-foreground">
              Opsional. Isi angka Pixel ID saja, bukan seluruh script Facebook Pixel.
            </p>
          </div>

          <div className="rounded-lg bg-muted/50 p-3 border border-border space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground block">Preview URL Publik</span>
            <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground break-all select-all">
              <Globe className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <span className="text-primary font-medium">
                {buildPublicPageLabel(effectiveSlug || "...", selectedDomain?.host)}
              </span>
            </div>
          </div>

          {error ? (
            <div className="flex items-center gap-2 rounded-md bg-destructive/10 p-3 text-xs text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <p className="font-medium">{error}</p>
            </div>
          ) : null}

          <DialogFooter className="gap-2 sm:gap-0 pt-4 border-t border-border">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => handleOpenChange(false)}
              disabled={pending}
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={pending || !slugValid || !metaPixelIdValid || !title.trim()}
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
