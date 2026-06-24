"use client";

import { useState, useEffect, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Globe, AlertCircle, Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import { buildPublicPageLabel } from "@/lib/public-page";
import { appToast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

type PageData = {
  id: number;
  slug: string;
  title: string;
  metaPixelId: string | null;
  published: boolean;
  domainId: number | null;
};

type DomainOption = {
  id: number;
  host: string;
};

interface EditPageDialogProps {
  page: PageData | null;
  isOpen: boolean;
  onClose: () => void;
  domains?: DomainOption[];
}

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

export function EditPageDialog({ page, isOpen, onClose, domains = [] }: EditPageDialogProps) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [metaPixelId, setMetaPixelId] = useState("");
  const [domainId, setDomainId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (page) {
      setTitle(page.title);
      setSlug(page.slug);
      setMetaPixelId(page.metaPixelId ?? "");
      setDomainId(page.domainId);
      setError(null);
    }
  }, [page]);

  const selectedDomain = domains.find((d) => d.id === domainId) ?? null;
  const slugValid = SLUG_PATTERN.test(slug);
  const metaPixelIdValid = !metaPixelId.trim() || META_PIXEL_ID_PATTERN.test(metaPixelId.trim());

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!page) return;
    setError(null);

    if (!title.trim()) {
      setError("Judul wajib diisi");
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
      await api(`/api/pages/${page.id}`, {
        method: "PATCH",
        body: {
          title: title.trim(),
          slug,
          domainId,
          metaPixelId: metaPixelId.trim() || null,
        },
      });
      appToast.success("Halaman berhasil diperbarui");
      onClose();
      router.refresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gagal memperbarui halaman";
      setError(msg);
      appToast.error(msg);
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="sm:max-w-md p-6">
        <DialogHeader className="space-y-1.5">
          <DialogTitle className="text-base font-semibold text-foreground">Edit Info Halaman</DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            Ubah judul halaman, slug rute, dan domain penargetan landing page Anda.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="space-y-2">
            <label className="text-xs font-medium text-foreground" htmlFor="edit-title">
              Judul Halaman
            </label>
            <Input
              id="edit-title"
              placeholder="e.g. Promo Lebaran 2026"
              className="bg-background border border-input focus-visible:ring-ring/20 focus-visible:border-ring transition-all text-sm h-9 rounded-md"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              disabled={pending}
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-foreground" htmlFor="edit-slug">
              Kustomisasi Slug URL
            </label>
            <Input
              id="edit-slug"
              placeholder="e.g. promo-lebaran-2026"
              className="bg-background border border-input focus-visible:ring-ring/20 focus-visible:border-ring transition-all font-mono text-sm h-9 rounded-md"
              value={slug}
              onChange={(e) => setSlug(slugify(e.target.value))}
              required
              disabled={pending}
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-foreground" htmlFor="edit-domain">
              Domain Penargetan
            </label>
            <Select
              value={domainId === null ? "global" : String(domainId)}
              onValueChange={(val) => setDomainId(val === "global" ? null : Number(val))}
              disabled={pending}
            >
              <SelectTrigger id="edit-domain" className="bg-background border border-input text-sm h-9 rounded-md">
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
            <label className="text-xs font-medium text-foreground" htmlFor="edit-meta-pixel-id">
              Meta Pixel ID
            </label>
            <Input
              id="edit-meta-pixel-id"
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
                {buildPublicPageLabel(slug || "...", selectedDomain?.host)}
              </span>
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-md bg-destructive/10 p-3 text-xs text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <p className="font-medium">{error}</p>
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-0 pt-4 border-t border-border">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onClose}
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
                  Menyimpan...
                </>
              ) : (
                "Simpan Perubahan"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
