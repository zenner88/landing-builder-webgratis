"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Search, X, Upload, Loader2, ChevronLeft, ChevronRight } from "lucide-react";
import { api } from "@/lib/api";
import { appToast } from "@/lib/toast";

type AssetItem = { src: string; type: string; name: string };
type PaginatedResult = {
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

type AssetPickerProps = {
  open: boolean;
  onSelect: (src: string) => void;
  onClose: () => void;
};

export function AssetPicker({ open, onSelect, onClose }: AssetPickerProps) {
  const [assets, setAssets] = useState<AssetItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const searchTimer = useRef<ReturnType<typeof setTimeout>>();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadAssets = useCallback(async (p: number, q: string) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(p), pageSize: "24" });
      if (q) params.set("search", q);
      const res = await api<PaginatedResult>(`/api/assets?${params}`);
      setAssets(res.data);
      setTotalPages(res.pagination.totalPages);
    } catch {
      appToast.error("Gagal memuat media");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) loadAssets(page, search);
  }, [open, page, search, loadAssets]);

  useEffect(() => {
    if (!open) return;
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 300);
    return () => { if (searchTimer.current) clearTimeout(searchTimer.current); };
  }, [searchInput, open]);

  async function handleUpload(files: FileList | null) {
    if (!files?.length) return;
    setUploading(true);
    try {
      const formData = new FormData();
      for (const file of files) formData.append("files", file);
      await api("/api/assets", { method: "POST", body: formData });
      appToast.success(`${files.length} file terupload`);
      setPage(1);
      await loadAssets(1, search);
    } catch {
      appToast.error("Gagal upload");
    } finally {
      setUploading(false);
    }
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 backdrop-blur-[2px] transition-all duration-200"
      onClick={onClose}
    >
      <div
        className="flex flex-col w-full max-w-[850px] w-[90%] max-h-[80vh] rounded-xl bg-white border border-slate-200 shadow-xl shadow-slate-200/50 font-sans text-xs"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-100">
          <span className="text-base font-semibold text-slate-800">Pilih Gambar</span>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-50 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search & Upload */}
        <div className="flex flex-wrap items-center gap-3 px-5 py-3.5 border-b border-slate-100 bg-slate-50/50">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Cari gambar berdasarkan nama..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-slate-700 placeholder-slate-400 text-xs outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
            />
          </div>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*"
            className="hidden"
            onChange={(e) => handleUpload(e.target.files)}
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="px-4 py-2 bg-primary hover:bg-primary/90 disabled:bg-primary/50 text-primary-foreground font-medium rounded-lg text-xs transition-colors flex items-center gap-2 shadow-sm cursor-pointer"
          >
            {uploading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Upload className="w-3.5 h-3.5" />
            )}
            Upload Media
          </button>
        </div>

        {/* Grid */}
        <div className="flex-1 overflow-y-auto p-5 min-h-[250px]">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="w-8 h-8 text-primary animate-spin" />
            </div>
          ) : assets.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <p className="text-slate-400 font-medium text-sm">Tidak ada gambar ditemukan</p>
              <p className="text-slate-300 text-xs mt-1">Coba kata kunci pencarian lain atau upload file baru</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {assets.map((asset) => (
                <button
                  key={asset.src}
                  onClick={() => onSelect(asset.src)}
                  className="group flex flex-col w-full border border-slate-200/80 rounded-xl bg-white cursor-pointer overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:shadow-slate-100 hover:border-slate-300"
                >
                  <div className="w-full aspect-square bg-slate-50 flex items-center justify-center p-3 relative overflow-hidden">
                    {/* Background checkerboard grid */}
                    <div className="absolute inset-0 bg-[linear-gradient(45deg,#f8fafc_25%,transparent_25%),linear-gradient(-45deg,#f8fafc_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#f8fafc_75%),linear-gradient(-45deg,transparent_75%,#f8fafc_75%)] bg-[size:16px_16px] bg-[position:0_0,0_8px,8px_-8px,8px_0px] opacity-60" />
                    {/* Image */}
                    <img
                      src={asset.src}
                      alt={asset.name}
                      className="max-w-full max-h-full object-contain relative z-10 transition-transform duration-200 group-hover:scale-105"
                    />
                  </div>
                  <div className="w-full px-3 py-2.5 border-t border-slate-100 text-left bg-white">
                    <p className="text-[10px] font-medium text-slate-700 truncate" title={asset.name}>
                      {asset.name}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-4 px-5 py-3 border-t border-slate-100 bg-slate-50/30">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="p-1 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-transparent transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-medium text-slate-500">
              Halaman {page} dari {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="p-1 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-transparent transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
