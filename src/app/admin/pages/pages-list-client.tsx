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
  Send,
  EyeOff
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { api } from "@/lib/api";
import { buildPublicPageHref, buildPublicPageLabel } from "@/lib/public-page";
import { appToast } from "@/lib/toast";
import { confirmModal } from "@/lib/confirm-modal";
import { EditPageDialog } from "./edit-page-dialog";
import { SaveTemplateDialog } from "./save-template-dialog";

type PageData = {
  id: number;
  slug: string;
  title: string;
  published: boolean;
  metaPixelId: string | null;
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

export function PagesListClient({ initialPages, domains = [], canManageTemplates }: Props) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [duplicatingId, setDuplicatingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  // Modal Triggers State
  const [templateDialog, setTemplateDialog] = useState<PageData | null>(null);
  const [editPage, setEditPage] = useState<PageData | null>(null);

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

                      <DropdownMenuItem onClick={() => setEditPage(p)} className="flex items-center gap-2 cursor-pointer">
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

      {/* Extracted Local Dialog Components */}
      <EditPageDialog
        page={editPage}
        isOpen={!!editPage}
        onClose={() => setEditPage(null)}
        domains={domains}
      />

      <SaveTemplateDialog
        page={templateDialog}
        isOpen={!!templateDialog}
        onClose={() => setTemplateDialog(null)}
      />
    </div>
  );
}
