"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, ExternalLink, Pencil, Calendar, Copy, Loader2, LayoutTemplate, Globe } from "lucide-react";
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
import { api } from "@/lib/api";
import { buildPublicPageHref, buildPublicPageLabel } from "@/lib/public-page";
import { appToast } from "@/lib/toast";
import { DeletePageButton } from "./delete-page-button";

type PageData = {
  id: number;
  slug: string;
  title: string;
  published: boolean;
  updatedAt: string | Date;
  domainId: number | null;
  domain: { id: number; host: string } | null;
};

type Props = {
  initialPages: PageData[];
  canManageTemplates?: boolean;
};

export function PagesListClient({ initialPages, canManageTemplates }: Props) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [duplicatingId, setDuplicatingId] = useState<number | null>(null);
  const [templateDialog, setTemplateDialog] = useState<PageData | null>(null);
  const [templateDesc, setTemplateDesc] = useState("");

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
                    <p className="truncate font-medium text-sm text-foreground">{p.title}</p>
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
                    <span className="font-mono text-[11px]">{buildPublicPageLabel(p.slug, p.domain?.host)}</span>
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
                <div className="flex items-center gap-2 flex-wrap">
                  {p.published ? (
                    <Button asChild variant="ghost" size="sm">
                      <a
                        href={buildPublicPageHref(p.slug, p.domain?.host)}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={p.domain ? `Hanya dapat diakses melalui domain: ${p.domain.host}` : "Dapat diakses dari semua host"}
                      >
                        <ExternalLink className="mr-1 h-3 w-3" /> Lihat
                      </a>
                    </Button>
                  ) : null}
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/admin/pages/${p.id}/edit`}>
                      <Pencil className="mr-1 h-3 w-3" /> Edit
                    </Link>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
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
                  >
                    {duplicatingId === p.id ? (
                      <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                    ) : (
                      <Copy className="mr-1 h-3 w-3" />
                    )}
                    Duplicate
                  </Button>
                  <DeletePageButton id={p.id} title={p.title} />
                  {canManageTemplates && (
                    <Button
                      variant="ghost"
                      size="sm"
                      title="Simpan sebagai template"
                      onClick={() => {
                        setTemplateDialog(p);
                        setTemplateDesc("");
                      }}
                    >
                      <LayoutTemplate className="mr-1 h-3 w-3" />
                      Template
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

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
