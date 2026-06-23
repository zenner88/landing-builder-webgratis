"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import Image from "next/image";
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
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  wrapperClassName,
  loading = "lazy",
  unoptimized = false,
}: {
  src: string;
  alt: string;
  className?: string;
  wrapperClassName?: string;
  loading?: "lazy" | "eager";
  unoptimized?: boolean;
}) {
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);

  return (
    <div className={cn("relative w-full h-full flex items-center justify-center", wrapperClassName)}>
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
        <Image
          src={src}
          alt={alt}
          fill
          unoptimized={unoptimized}
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 200px"
          className={cn(
            "object-cover transition-transform transition-opacity duration-300",
            loaded ? "opacity-100 scale-100" : "opacity-0 scale-95",
            className
          )}
          onLoad={() => setLoaded(true)}
          onError={() => setError(true)}
          priority={loading === "eager"}
        />
      )}
    </div>
  );
}

export type PaginatedAssetsResult = {
  data: AssetItem[];
  pagination: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
};

function getPageNumbers(currentPage: number, totalPages: number) {
  const pages: (number | "ellipsis")[] = [];
  
  if (totalPages <= 5) {
    for (let i = 1; i <= totalPages; i++) {
      pages.push(i);
    }
  } else {
    pages.push(1);
    
    let start = Math.max(2, currentPage - 1);
    let end = Math.min(totalPages - 1, currentPage + 1);
    
    if (currentPage <= 3) {
      end = 4;
    } else if (currentPage >= totalPages - 2) {
      start = totalPages - 3;
    }
    
    if (start > 2) {
      pages.push("ellipsis");
    }
    
    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    
    if (end < totalPages - 1) {
      pages.push("ellipsis");
    }
    
    pages.push(totalPages);
  }
  
  return pages;
}

export function MediaClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Get current params from URL
  const pageParam = searchParams?.get("page");
  const pageSizeParam = searchParams?.get("pageSize");
  const searchParam = searchParams?.get("search") ?? "";

  const page = pageParam ? parseInt(pageParam, 10) || 1 : 1;
  const pageSize = pageSizeParam ? parseInt(pageSizeParam, 10) || 24 : 24;

  const [assets, setAssets] = useState<AssetItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState(searchParam);
  const [pagination, setPagination] = useState<{
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  }>({
    page: 1,
    pageSize: 24,
    totalItems: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPreviousPage: false,
  });

  const [view, setView] = useState<"grid" | "list">("grid");
  const [uploading, setUploading] = useState(false);
  const [previewAsset, setPreviewAsset] = useState<AssetItem | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const updateUrlParams = useCallback((params: { page?: number; pageSize?: number; search?: string }) => {
    const newParams = new URLSearchParams(searchParams?.toString() ?? "");
    
    if (params.page !== undefined) {
      newParams.set("page", params.page.toString());
    }
    if (params.pageSize !== undefined) {
      newParams.set("pageSize", params.pageSize.toString());
    }
    if (params.search !== undefined) {
      if (params.search.trim()) {
        newParams.set("search", params.search.trim());
      } else {
        newParams.delete("search");
      }
    }
    
    router.push(`${pathname}?${newParams.toString()}`);
  }, [router, pathname, searchParams]);

  const loadAssets = useCallback(async (reqPage: number, reqPageSize: number, reqSearch: string) => {
    setLoading(true);
    try {
      const url = `/api/assets?page=${reqPage}&pageSize=${reqPageSize}&search=${encodeURIComponent(reqSearch)}`;
      const response = await api<PaginatedAssetsResult>(url);
      setAssets(response.data ?? []);
      setPagination(response.pagination);
      
      if (response.pagination.page !== reqPage) {
        const newParams = new URLSearchParams(searchParams?.toString() ?? "");
        newParams.set("page", response.pagination.page.toString());
        router.replace(`${pathname}?${newParams.toString()}`);
      }
    } catch {
      appToast.error("Gagal memuat media");
    } finally {
      setLoading(false);
    }
  }, [router, searchParams, pathname]);

  useEffect(() => {
    loadAssets(page, pageSize, searchParam);
  }, [page, pageSize, searchParam, loadAssets]);

  useEffect(() => {
    setSearchInput(searchParam);
  }, [searchParam]);

  useEffect(() => {
    if (searchInput === searchParam) return;

    const timer = setTimeout(() => {
      updateUrlParams({ search: searchInput, page: 1 });
    }, 300);

    return () => clearTimeout(timer);
  }, [searchInput, searchParam, updateUrlParams]);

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
      await loadAssets(page, pageSize, searchParam);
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

    const prevAssets = assets;

    setAssets((a) => a.filter((x) => x.name !== key));
    setPagination((p) => {
      const totalItems = p.totalItems - 1;
      const totalPages = Math.ceil(totalItems / p.pageSize) || 1;
      return { ...p, totalItems, totalPages };
    });
    if (previewAsset?.name === key) setPreviewAsset(null);

    try {
      await api("/api/assets", { method: "DELETE", body: { key } });
      appToast.success("File berhasil dihapus");
    } catch (err) {
      setAssets(prevAssets);
      setPagination((p) => {
        const totalItems = p.totalItems + 1;
        const totalPages = Math.ceil(totalItems / p.pageSize) || 1;
        return { ...p, totalItems, totalPages };
      });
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

  const filtered = assets;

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
      <div className="flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between bg-card p-4 rounded-lg border border-border">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Cari file..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="pl-10 bg-background border border-input focus-visible:ring-ring/20 focus-visible:border-ring transition-all text-sm h-10 rounded-md"
          />
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <div className="text-xs text-muted-foreground font-medium px-1">
            {pagination.totalItems > 0
              ? `${(pagination.page - 1) * pagination.pageSize + 1} - ${Math.min(
                  pagination.page * pagination.pageSize,
                  pagination.totalItems
                )} dari ${pagination.totalItems} file`
              : "0 file"}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground font-medium whitespace-nowrap">Baris:</span>
            <Select
              value={String(pageSize)}
              onValueChange={(val) => {
                const newSize = parseInt(val, 10);
                updateUrlParams({ pageSize: newSize, page: 1 });
              }}
            >
              <SelectTrigger size="sm" className="w-[70px]">
                <SelectValue placeholder="24" />
              </SelectTrigger>
              <SelectContent position="popper">
                <SelectItem value="12">12</SelectItem>
                <SelectItem value="24">24</SelectItem>
                <SelectItem value="48">48</SelectItem>
                <SelectItem value="96">96</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-0.5 rounded-md border border-border bg-background p-0.5 shrink-0">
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
                {searchParam ? "Tidak ditemukan" : "Belum ada media"}
              </p>
              <p className="text-xs text-muted-foreground">
                {searchParam
                  ? `Tidak ada file yang cocok dengan "${searchParam}"`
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
                  wrapperClassName="min-h-[150px]"
                  className="transition-transform duration-300 ease-out group-hover:scale-105"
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
              <div className="h-10 w-10 relative rounded-md overflow-hidden bg-muted shrink-0 border border-border">
                <MediaImage
                  src={asset.src}
                  alt={getDisplayName(asset.name)}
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

      {/* Pagination Controls */}
      {pagination.totalPages > 1 && (
        <div className="pt-4 flex justify-center">
          <Pagination>
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    if (pagination.hasPreviousPage) {
                      updateUrlParams({ page: pagination.page - 1 });
                    }
                  }}
                  className={!pagination.hasPreviousPage ? "pointer-events-none opacity-50" : "cursor-pointer"}
                  aria-disabled={!pagination.hasPreviousPage}
                />
              </PaginationItem>

              {getPageNumbers(pagination.page, pagination.totalPages).map((pageVal, idx) => {
                if (pageVal === "ellipsis") {
                  return (
                    <PaginationItem key={`ellipsis-${idx}`}>
                      <PaginationEllipsis />
                    </PaginationItem>
                  );
                }
                
                const isCurrent = pageVal === pagination.page;
                return (
                  <PaginationItem key={pageVal}>
                    <PaginationLink
                      href="#"
                      isActive={isCurrent}
                      onClick={(e) => {
                        e.preventDefault();
                        updateUrlParams({ page: pageVal });
                      }}
                      className="cursor-pointer"
                    >
                      {pageVal}
                    </PaginationLink>
                  </PaginationItem>
                );
              })}

              <PaginationItem>
                <PaginationNext
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    if (pagination.hasNextPage) {
                      updateUrlParams({ page: pagination.page + 1 });
                    }
                  }}
                  className={!pagination.hasNextPage ? "pointer-events-none opacity-50" : "cursor-pointer"}
                  aria-disabled={!pagination.hasNextPage}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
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
              <div className="flex items-center justify-center bg-muted/30 border border-border/50 rounded-xl overflow-hidden max-h-[50vh] min-h-[200px] w-full relative">
                <MediaImage
                  src={previewAsset.src}
                  alt={getDisplayName(previewAsset.name)}
                  unoptimized
                  wrapperClassName="min-h-[200px]"
                  className="object-contain"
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
