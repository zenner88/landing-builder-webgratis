"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  ExternalLink,
  Pencil,
  Calendar,
  Copy,
  Loader2,
  LayoutTemplate,
  Globe,
  MoreVertical,
  Settings,
  Trash2,
  AlertCircle,
  Send,
  EyeOff
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { api } from "@/lib/api";
import { buildPublicPageHref, buildPublicPageLabel } from "@/lib/public-page";
import { appToast } from "@/lib/toast";
import { confirmModal } from "@/lib/confirm-modal";

type PageData = {
  id: number;
  slug: string;
  title: string;
  published: boolean;
  updatedAt: string | Date;
  domainId: number | null;
  domain: { id: number; host: string } | null;
};

type DomainOption = {
  id: number;
  host: string;
};

type Props = {
  initialPages: PageData[];
  domains?: DomainOption[];
  canManageTemplates?: boolean;
};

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

export function PagesListClient({ initialPages, domains = [], canManageTemplates }: Props) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [duplicatingId, setDuplicatingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [templateDialog, setTemplateDialog] = useState<PageData | null>(null);
  const [templateDesc, setTemplateDesc] = useState("");

  // Edit Page Info Modal State
  const [editPage, setEditPage] = useState<PageData | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editSlug, setEditSlug] = useState("");
  const [editDomainId, setEditDomainId] = useState<number | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [editPending, setEditPending] = useState(false);

  // Toggle Publish State
  const [publishingId, setPublishingId] = useState<number | null>(null);

  async function handleTogglePublish(id: number, currentPublished: boolean) {
    setPublishingId(id);
    try {
      await api(`/api/pages/${id}`, {
        method: "PATCH",
        body: { published: !currentPublished },
      });
      appToast.success(!currentPublished ? "Halaman dipublikasikan" : "Halaman dijadikan draft");
      router.refresh();
    } catch (err) {
      appToast.error(err instanceof Error ? err.message : "Gagal mengubah status publikasi");
    } finally {
      setPublishingId(null);
    }
  }

  const filteredPages = initialPages.filter((p) =>
    p.title.toLowerCase().includes(search.toLowerCase()) ||
    p.slug.toLowerCase().includes(search.toLowerCase())
  );

  function formatDate(dStr: string | Date) {
    return new Date(dStr).toLocaleString("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  }

  const openEditModal = (page: PageData) => {
    setEditPage(page);
    setEditTitle(page.title);
    setEditSlug(page.slug);
    setEditDomainId(page.domainId);
    setEditError(null);
    setEditPending(false);
  };

  async function handleEditSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editPage) return;
    setEditError(null);

    if (!editTitle.trim()) {
      setEditError("Judul wajib diisi");
      return;
    }
    if (!SLUG_PATTERN.test(editSlug)) {
      setEditError("Slug tidak valid. Gunakan huruf kecil, angka, dan tanda hubung (-).");
      return;
    }

    setEditPending(true);
    try {
      await api(`/api/pages/${editPage.id}`, {
        method: "PATCH",
        body: {
          title: editTitle.trim(),
          slug: editSlug,
          domainId: editDomainId,
        },
      });
      appToast.success("Halaman berhasil diperbarui");
      setEditPage(null);
      router.refresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gagal memperbarui halaman";
      setEditError(msg);
      appToast.error(msg);
    } finally {
      setEditPending(false);
    }
  }

  async function handleDelete(id: number, title: string) {
    const confirmed = await confirmModal(`Hapus "${title}"? Tindakan ini tidak dapat dibatalkan.`, {
      title: "Hapus Halaman",
      confirmText: "Hapus",
      cancelText: "Batal",
      destructive: true,
    });
    if (!confirmed) return;

    setDeletingId(id);
    try {
      await api(`/api/pages/${id}`, { method: "DELETE" });
      appToast.success(`Halaman "${title}" dihapus`);
      router.refresh();
    } catch (err) {
      appToast.error(err instanceof Error ? err.message : "Gagal menghapus halaman");
    } finally {
      setDeletingId(null);
    }
  }

  const selectedEditDomain = domains.find((d) => d.id === editDomainId) ?? null;
  const editSlugValid = SLUG_PATTERN.test(editSlug);

  return (
    <div className="space-y-6">
      {/* Search and Action Bar */}
      <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-center justify-between bg-card p-4 rounded-lg border border-border">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Cari berdasarkan judul atau slug..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 bg-background border border-input focus-visible:ring-ring/20 focus-visible:border-ring transition-all text-sm h-10 rounded-md"
          />
        </div>
        <div className="text-xs text-muted-foreground font-medium self-center px-1">
          {filteredPages.length} dari {initialPages.length} halaman
        </div>
      </div>

      {filteredPages.length === 0 ? (
        <Card className="border-dashed border-border bg-card">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center space-y-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-muted text-muted-foreground border border-border">
              <Search className="h-5 w-5" />
            </div>
            <div className="space-y-1.5 max-w-sm">
              <CardTitle className="text-sm font-medium text-foreground">Halaman tidak ditemukan</CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Tidak ada landing page yang cocok dengan pencarian &quot;{search}&quot;. Coba kata kunci lain atau buat halaman baru.
              </CardDescription>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="border border-border bg-card overflow-hidden">
          <CardContent className="p-0 divide-y divide-border">
            {filteredPages.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-4 p-4 hover:bg-muted/30 transition-colors"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <Link
                      href={`/admin/pages/${p.id}/edit`}
                      className="hover:underline font-medium text-sm text-foreground transition-all duration-150"
                    >
                      {p.title}
                    </Link>
                    {p.published ? (
                      <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 text-[10px] font-medium px-2 py-0.5 rounded-full h-auto">
                        Published
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="text-[10px] font-medium px-2 py-0.5 rounded-full h-auto">
                        Draft
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground flex-wrap">
                    {p.published ? (
                      <a
                        href={buildPublicPageHref(p.slug, p.domain?.host)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono text-[11px] hover:underline hover:text-foreground text-muted-foreground/90 transition-colors duration-150"
                        title={p.domain ? `Buka di domain: ${p.domain.host}` : "Buka halaman publik"}
                      >
                        {buildPublicPageLabel(p.slug, p.domain?.host)}
                      </a>
                    ) : (
                      <span className="font-mono text-[11px]">{buildPublicPageLabel(p.slug, p.domain?.host)}</span>
                    )}
                    <span className="text-muted-foreground/30">|</span>
                    {p.domain ? (
                      <Badge variant="outline" className="text-[10px] font-medium border-border/80 px-2 py-0 h-auto flex items-center gap-1">
                        <Globe className="h-2.5 w-2.5 text-muted-foreground" />
                        {p.domain.host}
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-[10px] font-medium border-border/80 bg-muted/30 px-2 py-0 h-auto">
                        Global
                      </Badge>
                    )}
                    <span className="text-muted-foreground/30">|</span>
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3 w-3 text-muted-foreground" /> {formatDate(p.updatedAt)}
                    </span>
                  </div>
                </div>

                {/* Dropdown Action Menu */}
                <div className="flex items-center gap-2">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8 rounded-md">
                        <MoreVertical className="h-4 w-4 text-muted-foreground" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48">
                      <DropdownMenuItem asChild>
                        <Link href={`/admin/pages/${p.id}/edit`} className="flex items-center gap-2 cursor-pointer">
                          <Pencil className="h-3.5 w-3.5" />
                          <span>Buka Editor</span>
                        </Link>
                      </DropdownMenuItem>

                      {p.published && (
                        <DropdownMenuItem asChild>
                          <a
                            href={buildPublicPageHref(p.slug, p.domain?.host)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-2 cursor-pointer"
                            title={p.domain ? `Hanya dapat diakses melalui domain: ${p.domain.host}` : "Dapat diakses dari semua host"}
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            <span>Preview</span>
                          </a>
                        </DropdownMenuItem>
                      )}

                      <DropdownMenuItem
                        disabled={publishingId === p.id}
                        onClick={() => handleTogglePublish(p.id, p.published)}
                        className="flex items-center gap-2 cursor-pointer"
                      >
                        {publishingId === p.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : p.published ? (
                          <EyeOff className="h-3.5 w-3.5" />
                        ) : (
                          <Send className="h-3.5 w-3.5" />
                        )}
                        <span>{p.published ? "Jadikan Draft" : "Publish Halaman"}</span>
                      </DropdownMenuItem>

                      <DropdownMenuItem onClick={() => openEditModal(p)} className="flex items-center gap-2 cursor-pointer">
                        <Settings className="h-3.5 w-3.5" />
                        <span>Edit Info</span>
                      </DropdownMenuItem>

                      <DropdownMenuItem
                        disabled={duplicatingId === p.id}
                        onClick={async () => {
                          setDuplicatingId(p.id);
                          try {
                            const data = await api<{ id: number }>(
                              `/api/pages/${p.id}/duplicate`,
                              { method: "POST" }
                            );
                            appToast.success("Halaman diduplikasi");
                            router.push(`/admin/pages/${data.id}/edit`);
                          } catch (err) {
                            setDuplicatingId(null);
                            appToast.error(err instanceof Error ? err.message : "Gagal menduplikasi halaman");
                          }
                        }}
                        className="flex items-center gap-2 cursor-pointer"
                      >
                        {duplicatingId === p.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        <span>Duplicate</span>
                      </DropdownMenuItem>

                       {canManageTemplates && (
                        <DropdownMenuItem
                          onClick={() => {
                            setTemplateDialog(p);
                            setTemplateDesc("");
                          }}
                          className="flex items-center gap-2 cursor-pointer"
                        >
                          <LayoutTemplate className="h-3.5 w-3.5" />
                          <span>Simpan sebagai Template</span>
                        </DropdownMenuItem>
                      )}

                      <DropdownMenuSeparator />

                      <DropdownMenuItem
                        variant="destructive"
                        disabled={deletingId === p.id}
                        onClick={() => handleDelete(p.id, p.title)}
                        className="flex items-center gap-2 cursor-pointer"
                      >
                        {deletingId === p.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="h-3.5 w-3.5" />
                        )}
                        <span>Hapus</span>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Edit Page Metadata Modal */}
      <Dialog
        open={!!editPage}
        onOpenChange={(o) => {
          if (!o) setEditPage(null);
        }}
      >
        <DialogContent className="sm:max-w-md p-6">
          <DialogHeader className="space-y-1.5">
            <DialogTitle className="text-base font-semibold text-foreground">Edit Info Halaman</DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Ubah judul halaman, slug rute, dan domain penargetan landing page Anda.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleEditSubmit} className="space-y-4 pt-2">
            <div className="space-y-2">
              <label className="text-xs font-medium text-foreground" htmlFor="edit-title">
                Judul Halaman
              </label>
              <Input
                id="edit-title"
                placeholder="e.g. Promo Lebaran 2026"
                className="bg-background border border-input focus-visible:ring-ring/20 focus-visible:border-ring transition-all text-sm h-9 rounded-md"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                required
                disabled={editPending}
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
                value={editSlug}
                onChange={(e) => setEditSlug(slugify(e.target.value))}
                required
                disabled={editPending}
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-foreground" htmlFor="edit-domain">
                Domain Penargetan
              </label>
              <Select
                value={editDomainId === null ? "global" : String(editDomainId)}
                onValueChange={(val) => setEditDomainId(val === "global" ? null : Number(val))}
                disabled={editPending}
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

            <div className="rounded-lg bg-muted/50 p-3 border border-border space-y-1.5">
              <span className="text-xs font-medium text-muted-foreground block">Preview URL Publik</span>
              <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground break-all select-all">
                <Globe className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                <span className="text-primary font-medium">
                  {buildPublicPageLabel(editSlug || "...", selectedEditDomain?.host)}
                </span>
              </div>
            </div>

            {editError && (
              <div className="flex items-center gap-2 rounded-md bg-destructive/10 p-3 text-xs text-destructive">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <p className="font-medium">{editError}</p>
              </div>
            )}

            <DialogFooter className="gap-2 sm:gap-0 pt-4 border-t border-border">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setEditPage(null)}
                disabled={editPending}
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={editPending || !editSlugValid || !editTitle.trim()}
              >
                {editPending ? (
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

      {/* Save as Template Modal */}
      <Dialog
        open={!!templateDialog}
        onOpenChange={(o) => { if (!o) setTemplateDialog(null); }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Simpan sebagai Template</DialogTitle>
            <DialogDescription>
              Halaman &ldquo;{templateDialog?.title}&rdquo; akan tersedia sebagai template untuk semua user.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5 py-2">
            <label className="text-xs font-medium text-foreground">Deskripsi (opsional)</label>
            <Input
              value={templateDesc}
              onChange={(e) => setTemplateDesc(e.target.value)}
              placeholder="Jelaskan template ini..."
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setTemplateDialog(null)}
            >
              Batal
            </Button>
            <Button
              onClick={async () => {
                if (!templateDialog) return;
                try {
                  await api(`/api/pages/${templateDialog.id}`, {
                    method: "PATCH",
                    body: { isTemplate: true, description: templateDesc || null },
                  });
                  appToast.success("Disimpan sebagai template");
                  setTemplateDialog(null);
                  router.refresh();
                } catch (err) {
                  appToast.error(err instanceof Error ? err.message : "Gagal menyimpan template");
                }
              }}
            >
              Simpan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
