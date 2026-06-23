"use client";

import { useState, type FormEvent } from "react";
import { Plus, Pencil, Trash2, Loader2, AlertCircle, Calendar, Search, Globe } from "lucide-react";
import { api } from "@/lib/api";
import { appToast } from "@/lib/toast";
import { confirmModal } from "@/lib/confirm-modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

type DomainData = {
  id: number;
  host: string;
  createdAt: string | Date;
  updatedAt: string | Date;
};

type DialogMode = "create" | "edit" | null;

function formatDate(d: Date | string) {
  return new Date(d).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function DomainsClient({
  initialDomains,
}: {
  initialDomains: DomainData[];
}) {
  const [domains, setDomains] = useState<DomainData[]>(initialDomains);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [dialogMode, setDialogMode] = useState<DialogMode>(null);
  const [editDomain, setEditDomain] = useState<DomainData | null>(null);
  const [form, setForm] = useState<{
    host: string;
  }>({
    host: "",
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [formPending, setFormPending] = useState(false);

  function openCreate() {
    setEditDomain(null);
    setForm({ host: "" });
    setFormError(null);
    setDialogMode("create");
  }

  function openEdit(domain: DomainData) {
    setEditDomain(domain);
    setForm({
      host: domain.host,
    });
    setFormError(null);
    setDialogMode("edit");
  }

  function closeDialog() {
    setDialogMode(null);
    setEditDomain(null);
  }

  async function loadDomains() {
    try {
      const data = await api<DomainData[]>("/api/domains");
      setDomains(data);
      setError(null);
    } catch {
      setError("Gagal memuat data domains");
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    setFormPending(true);

    try {
      if (dialogMode === "create") {
        await api("/api/domains", {
          method: "POST",
          body: { host: form.host },
        });
        appToast.success("Domain berhasil dibuat");
      } else if (dialogMode === "edit" && editDomain) {
        if (form.host === editDomain.host) {
          closeDialog();
          return;
        }
        await api(`/api/domains/${editDomain.id}`, {
          method: "PATCH",
          body: { host: form.host },
        });
        appToast.success("Domain berhasil diperbarui");
      }
      closeDialog();
      await loadDomains();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gagal menyimpan domain";
      setFormError(msg);
      appToast.error(msg);
    } finally {
      setFormPending(false);
    }
  }

  async function handleDelete(domain: DomainData) {
    const confirmed = await confirmModal(
      `Hapus domain "${domain.host}"? Tindakan ini tidak dapat dibatalkan.`,
      {
        title: "Hapus Domain",
        confirmText: "Hapus",
        cancelText: "Batal",
        destructive: true,
      }
    );
    if (!confirmed) return;

    try {
      await api(`/api/domains/${domain.id}`, { method: "DELETE" });
      appToast.success(`Domain "${domain.host}" dihapus`);
      await loadDomains();
    } catch (err) {
      appToast.error(err instanceof Error ? err.message : "Gagal menghapus domain");
    }
  }

  const filteredDomains = domains.filter((d) =>
    d.host.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex-1 space-y-6 p-6 md:p-10 max-w-6xl mx-auto w-full">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Domains
          </h1>
          <p className="text-sm text-muted-foreground">
            Kelola domain kustom untuk landing page Anda.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="mr-1.5 h-4 w-4" />
          Add Domain
        </Button>
      </div>

      {error ? (
        <div className="flex items-center gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      ) : null}

      <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-center justify-between bg-card p-4 rounded-lg border border-border">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Cari berdasarkan host..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 bg-background border border-input focus-visible:ring-ring/20 focus-visible:border-ring transition-all text-sm h-10 rounded-md"
          />
        </div>
        <div className="text-xs text-muted-foreground font-medium self-center px-1">
          {filteredDomains.length} dari {domains.length} domain
        </div>
      </div>

      <div className="border border-border bg-card rounded-lg overflow-hidden">
        {filteredDomains.length === 0 ? (
          <div className="text-center py-12 text-sm text-muted-foreground">
            {search ? `Tidak ada domain yang cocok dengan "${search}"` : "Belum ada domain kustom."}
          </div>
        ) : (
          <div className="divide-y divide-border">
            {filteredDomains.map((domain) => (
              <div key={domain.id} className="flex items-center justify-between px-5 py-3.5 hover:bg-muted/30 transition-colors">
                <div className="space-y-1 min-w-0 pr-4 flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted text-muted-foreground border border-border shrink-0">
                    <Globe className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{domain.host}</p>
                    <div className="text-xs text-muted-foreground flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 shrink-0" />
                      Dibuat pada {formatDate(domain.createdAt)}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <Button variant="ghost" size="icon-sm" onClick={() => openEdit(domain)} title="Edit domain">
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="destructive" size="icon-sm" onClick={() => handleDelete(domain)} title="Hapus domain">
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Dialog open={dialogMode !== null} onOpenChange={(open) => !open && closeDialog()}>
        <DialogContent className="sm:max-w-md p-6">
          <DialogHeader className="space-y-1.5">
            <DialogTitle className="text-base font-semibold text-foreground">
              {dialogMode === "create" ? "Tambah Domain" : "Edit Domain"}
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              {dialogMode === "create"
                ? "Masukkan hostname untuk domain kustom baru."
                : "Ubah hostname untuk domain kustom ini."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 pt-2">
            <div className="space-y-2">
              <label className="text-xs font-medium text-foreground" htmlFor="host">
                Hostname / Domain
              </label>
              <Input
                id="host"
                placeholder="e.g. promo.perusahaan.com"
                className="bg-background border border-input focus-visible:ring-ring/20 focus-visible:border-ring transition-all text-sm h-9 rounded-md"
                value={form.host}
                onChange={(e) => setForm({ ...form, host: e.target.value })}
                required
                disabled={formPending}
              />
            </div>
            {formError ? (
              <div className="flex items-center gap-2 rounded-md bg-destructive/10 p-3 text-xs text-destructive">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <p className="font-medium">{formError}</p>
              </div>
            ) : null}
            <DialogFooter className="gap-2 sm:gap-0 pt-4 border-t border-border">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={closeDialog}
                disabled={formPending}
              >
                Batal
              </Button>
              <Button type="submit" disabled={formPending}>
                {formPending ? (
                  <>
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    Menyimpan...
                  </>
                ) : (
                  "Simpan"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
