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
      className="fixed inset-0 z-[100] flex items-center justify-center"
      style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
      onClick={onClose}
    >
      <div
        className="flex flex-col w-full"
        style={{
          maxWidth: "850px",
          width: "90%",
          maxHeight: "80vh",
          borderRadius: "3px",
          backgroundColor: "#2d2d2d",
          color: "#ddd",
          fontFamily: "Helvetica, sans-serif",
          fontSize: "0.75rem",
          boxShadow: "0 0 7px rgba(0,0,0,.5)",
          border: "1px solid rgba(0,0,0,.2)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
            padding: "10px 15px 7px",
            borderBottom: "1px solid #1a1a1a",
          }}
        >
          <span style={{ fontSize: "1rem", fontWeight: "lighter" }}>Pilih Gambar</span>
          <button
            onClick={onClose}
            style={{
              background: "none",
              border: "none",
              color: "#ddd",
              cursor: "pointer",
              opacity: 0.7,
              fontSize: "20px",
              lineHeight: 0,
              padding: 0,
            }}
          >
            <X style={{ width: "14px", height: "14px" }} />
          </button>
        </div>

        {/* Search & Upload */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            padding: "10px 15px",
            borderBottom: "1px solid #1a1a1a",
          }}
        >
          <div style={{ position: "relative", flex: 1 }}>
            <Search
              style={{
                position: "absolute",
                left: "8px",
                top: "50%",
                transform: "translateY(-50%)",
                width: "12px",
                height: "12px",
                color: "#888",
              }}
            />
            <input
              type="text"
              placeholder="Cari gambar..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              style={{
                width: "100%",
                padding: "5px 8px 5px 24px",
                backgroundColor: "#444",
                border: "1px solid rgba(0,0,0,0.1)",
                borderRadius: "2px",
                color: "#ddd",
                fontSize: "0.75rem",
                outline: "none",
                boxShadow: "1px 1px 0 rgba(255,255,255,0.1)",
                boxSizing: "border-box",
              }}
            />
          </div>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*"
            style={{ display: "none" }}
            onChange={(e) => handleUpload(e.target.files)}
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            style={{
              background: "#444",
              border: "none",
              borderRadius: "2px",
              padding: "5px 8px",
              color: "#ddd",
              cursor: "pointer",
              fontSize: "0.75rem",
              opacity: uploading ? 0.5 : 0.85,
              display: "inline-flex",
              alignItems: "center",
              gap: "4px",
              whiteSpace: "nowrap",
            }}
          >
            {uploading ? <Loader2 style={{ width: "12px", height: "12px" }} /> : <Upload style={{ width: "12px", height: "12px" }} />}
            Upload
          </button>
        </div>

        {/* Grid */}
        <div style={{ flex: 1, overflowY: "auto", padding: "15px" }}>
          {loading ? (
            <div style={{ display: "flex", justifyContent: "center", padding: "40px 0" }}>
              <Loader2 style={{ width: "16px", height: "16px", color: "#888" }} />
            </div>
          ) : assets.length === 0 ? (
            <p style={{ textAlign: "center", padding: "40px 0", color: "#888", margin: 0 }}>
              Tidak ada gambar
            </p>
          ) : (
            <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
              {assets.map((asset) => (
                <button
                  key={asset.src}
                  onClick={() => onSelect(asset.src)}
                  style={{
                    width: "calc(25% - 8px)",
                    border: "1px solid rgba(0,0,0,0.2)",
                    borderRadius: "3px",
                    backgroundColor: "#444",
                    cursor: "pointer",
                    padding: 0,
                    boxSizing: "border-box",
                    overflow: "hidden",
                    boxShadow: "0 1px 0 0 rgba(0,0,0,0.15)",
                    transition: "box-shadow 0.2s",
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.boxShadow = "0 3px 4px 0 rgba(0,0,0,0.15)"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.boxShadow = "0 1px 0 0 rgba(0,0,0,0.15)"; }}
                >
                  <div
                    style={{
                      width: "100%",
                      aspectRatio: "1",
                      backgroundImage: `url(${asset.src})`,
                      backgroundSize: "contain",
                      backgroundRepeat: "no-repeat",
                      backgroundPosition: "center",
                    }}
                  />
                  <div
                    style={{
                      padding: "4px 6px",
                      fontSize: "0.65rem",
                      color: "#aaa",
                      textAlign: "left",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      borderTop: "1px solid rgba(0,0,0,0.15)",
                    }}
                  >
                    {asset.name}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
              padding: "10px 15px",
              borderTop: "1px solid #1a1a1a",
            }}
          >
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              style={{
                background: "none",
                border: "none",
                color: "#ddd",
                cursor: page <= 1 ? "default" : "pointer",
                opacity: page <= 1 ? 0.3 : 0.7,
                padding: "2px",
                display: "flex",
              }}
            >
              <ChevronLeft style={{ width: "14px", height: "14px" }} />
            </button>
            <span style={{ color: "#888", fontSize: "0.75rem" }}>
              {page} / {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              style={{
                background: "none",
                border: "none",
                color: "#ddd",
                cursor: page >= totalPages ? "default" : "pointer",
                opacity: page >= totalPages ? 0.3 : 0.7,
                padding: "2px",
                display: "flex",
              }}
            >
              <ChevronRight style={{ width: "14px", height: "14px" }} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
