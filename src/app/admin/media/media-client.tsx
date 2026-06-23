"use client";

import { useState, useEffect, useRef } from "react";
import {
  Upload,
  Trash2,
  Copy,
  Check,
  Search,
  ImageIcon,
  Loader2,
  LayoutGrid,
  List,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { api } from "@/lib/api";
import { appToast } from "@/lib/toast";
import { confirmModal } from "@/lib/confirm-modal";
import { cn } from "@/lib/utils";

type AssetItem = {
  src: string;
  type: string;
  name: string;
};

function getDisplayName(key: string): string {
  const parts = key.replace("uploads/", "").split("/");
  const last = parts[parts.length - 1];
  return last;
}

function MediaImage({
  src,
  alt,
  className,
  loading = "lazy",
}: {
  src: string;
  alt: string;
  className?: string;
  loading?: "lazy" | "eager";
}) {
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);

  return (
    <div className="relative w-full h-full flex items-center justify-center min-h-[150px]">
      {!loaded && !error && (
        <div className="absolute inset-0 bg-muted-foreground/5 animate-pulse flex items-center justify-center">
          <ImageIcon className="h-6 w-6 text-muted-foreground/30 animate-pulse" />
        </div>
      )}
      {error ? (
        <div className="absolute inset-0 bg-muted flex flex-col items-center justify-center gap-1.5 p-4 text-center">
          <ImageIcon className="h-5 w-5 text-destructive/50" />
          <span className="text-[10px] text-muted-foreground font-medium truncate max-w-full">Gagal memuat</span>
        </div>
      ) : (
        <img
          src={src}
          alt={alt}
          className={`${className} transition-all duration-300 ${
            loaded ? "opacity-100 scale-100" : "opacity-0 scale-95"
          }`}
          onLoad={() => setLoaded(true)}
          onError={() => setError(true)}
          loading={loading}
        />
      )}
    </div>
  );
}

export function MediaClient() {
  const [assets, setAssets] = useState<AssetItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [uploading, setUploading] = useState(false);
  const [previewAsset, setPreviewAsset] = useState<AssetItem | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function loadAssets() {
    try {
      const data = await api<{ data: AssetItem[] }>("/api/assets");
      setAssets(data.data ?? []);
    } catch {
      appToast.error("Gagal memuat media");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAssets();
  }, []);

  async function handleUpload(files: FileList | null) {
    if (!files?.length) return;

    setUploading(true);
    try {
      const formData = new FormData();
      for (const file of files) {
        formData.append("files", file);
      }

      await api("/api/assets", { method: "POST", body: formData });
      appToast.success(`${files.length} file berhasil diupload`);
      await loadAssets();
    } catch (err) {
      appToast.error(err instanceof Error ? err.message : "Upload gagal");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleDelete(key: string) {
    const confirmed = await confirmModal("Hapus file ini?", {
      title: "Hapus Media",
      confirmText: "Hapus",
      destructive: true,
    });
    if (!confirmed) return;

    try {
      await api("/api/assets", {
        method: "DELETE",
        body: { key },
      });
      appToast.success("File berhasil dihapus");
      if (previewAsset?.name === key) setPreviewAsset(null);
      await loadAssets();
    } catch (err) {
      appToast.error(err instanceof Error ? err.message : "Gagal menghapus file");
    }
  }

  async function copyUrl(src: string) {
    try {
      const url = `${window.location.origin}${src}`;
      await navigator.clipboard.writeText(url);
      setCopiedId(src);
      appToast.success("URL disalin");
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      appToast.error("Gagal menyalin URL");
    }
  }

  const filtered = assets.filter((a) =>
    getDisplayName(a.name).toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex-1 space-y-6 p-6 md:p-10 max-w-6xl mx-auto w-full">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Media
          </h1>
          <p className="text-sm text-muted-foreground">
            Kelola gambar dan aset visual untuk landing page Anda.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*"
            className="hidden"
            onChange={(e) => handleUpload(e.target.files)}
          />
          <Button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
          >
            {uploading ? (
              <>
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                Mengupload...
              </>
            ) : (
              <>
                <Upload className="mr-1.5 h-3.5 w-3.5" />
                Upload Media
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-center justify-between bg-card p-4 rounded-lg border border-border">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Cari file..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 bg-background border border-input focus-visible:ring-ring/20 focus-visible:border-ring transition-all text-sm h-10 rounded-md"
          />
        </div>
        <div className="flex items-center gap-3">
          <div className="text-xs text-muted-foreground font-medium self-center px-1">
            {filtered.length} dari {assets.length} file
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

      {/* Drop Zone & Upload Trigger Area */}
      <div
        className={`border-2 border-dashed rounded-lg p-10 text-center text-xs transition-all duration-200 cursor-pointer ${
          isDragging
            ? "border-primary bg-primary/5 text-primary scale-[1.01]"
            : "border-border bg-muted/30 hover:bg-muted/50 text-muted-foreground"
        }`}
        onClick={() => fileInputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragEnter={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          setIsDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          handleUpload(e.dataTransfer.files);
        }}
      >
        <Upload className={`mx-auto h-7 w-7 mb-3 transition-colors ${
          isDragging ? "text-primary" : "text-muted-foreground/60"
        }`} />
        <p className="font-semibold text-sm mb-1 text-foreground">
          Seret & lepas file ke sini
        </p>
        <p className="text-xs text-muted-foreground">
          atau <span className="text-primary underline font-medium">klik di sini</span> untuk memilih file gambar
        </p>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : filtered.length === 0 ? (
        <Card className="border-dashed border-border bg-card">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center space-y-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-muted text-muted-foreground border border-border">
              <ImageIcon className="h-5 w-5" />
            </div>
            <div className="space-y-1.5 max-w-sm">
              <p className="text-sm font-medium text-foreground">
                {search ? "Tidak ditemukan" : "Belum ada media"}
              </p>
              <p className="text-xs text-muted-foreground">
                {search
                  ? `Tidak ada file yang cocok dengan "${search}"`
                  : "Upload gambar untuk mulai mengelola aset visual Anda."}
              </p>
            </div>
          </CardContent>
        </Card>
      ) : view === "grid" ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {filtered.map((asset) => (
            <Card
              key={asset.name}
              className="group border border-border bg-card overflow-hidden hover:border-border/80 transition-all duration-200 cursor-pointer"
              onClick={() => setPreviewAsset(asset)}
            >
              <div className="aspect-square relative overflow-hidden bg-muted">
                <MediaImage
                  src={asset.src}
                  alt={getDisplayName(asset.name)}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors duration-200 flex items-center justify-center opacity-0 group-hover:opacity-100">
                  <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
                    <Button
                      variant="secondary"
                      size="icon"
                      className="bg-white/90 hover:bg-white text-foreground"
                      onClick={() => copyUrl(asset.src)}
                      title="Salin URL"
                    >
                      {copiedId === asset.src ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </Button>
                    <Button
                      variant="secondary"
                      size="icon"
                      className="bg-white/90 hover:bg-destructive hover:text-destructive-foreground text-foreground"
                      onClick={() => handleDelete(asset.name)}
                      title="Hapus"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
              <div className="p-3">
                <p className="text-xs font-medium text-foreground truncate">
                  {getDisplayName(asset.name)}
                </p>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <div className="border border-border bg-card rounded-lg overflow-hidden divide-y divide-border">
          {filtered.map((asset) => (
            <div
              key={asset.name}
              className="flex items-center gap-3 px-4 py-2.5 hover:bg-muted/30 transition-colors cursor-pointer"
              onClick={() => setPreviewAsset(asset)}
            >
              <div className="h-10 w-10 rounded-md overflow-hidden bg-muted shrink-0 border border-border">
                <MediaImage
                  src={asset.src}
                  alt={getDisplayName(asset.name)}
                  className="h-full w-full object-cover"
                  loading="lazy"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-foreground truncate">
                  {getDisplayName(asset.name)}
                </p>
                <p className="text-xs text-muted-foreground truncate font-mono">
                  {asset.src}
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => copyUrl(asset.src)}
                  title="Salin URL"
                >
                  {copiedId === asset.src ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => handleDelete(asset.name)}
                  title="Hapus"
                  className="text-destructive hover:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Preview Dialog */}
      <Dialog
        open={!!previewAsset}
        onOpenChange={(open) => {
          if (!open) setPreviewAsset(null);
        }}
      >
        <DialogContent className="sm:max-w-2xl bg-card border border-border p-6 rounded-2xl shadow-xl animate-in fade-in zoom-in duration-200">
          <DialogHeader className="pr-8">
            <DialogTitle className="text-sm font-bold text-foreground truncate" title={previewAsset ? getDisplayName(previewAsset.name) : ""}>
              {previewAsset ? getDisplayName(previewAsset.name) : ""}
            </DialogTitle>
          </DialogHeader>
          {previewAsset && (
            <div className="space-y-4 pt-2">
              <div className="flex items-center justify-center bg-muted/30 border border-border/50 rounded-xl overflow-hidden max-h-[50vh] min-h-[200px] w-full">
                <MediaImage
                  src={previewAsset.src}
                  alt={getDisplayName(previewAsset.name)}
                  className="max-w-full max-h-[50vh] object-contain"
                  loading="eager"
                />
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
                <div className="text-xs text-muted-foreground font-mono bg-muted/50 border border-border/50 rounded-xl px-3 py-2 truncate select-all flex-grow max-w-full sm:max-w-[360px]" title={previewAsset.src}>
                  {previewAsset.src}
                </div>
                <div className="flex gap-2 shrink-0">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-9 text-xs font-semibold rounded-xl border-border hover:bg-muted text-foreground transition-all flex items-center gap-1.5"
                    onClick={() => copyUrl(previewAsset.src)}
                  >
                    {copiedId === previewAsset.src ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                        Tersalin
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 shrink-0" />
                        Salin URL
                      </>
                    )}
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    className="h-9 text-xs font-semibold rounded-xl transition-all flex items-center gap-1.5"
                    onClick={() => handleDelete(previewAsset.name)}
                  >
                    <Trash2 className="h-3.5 w-3.5 shrink-0" />
                    Hapus
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
