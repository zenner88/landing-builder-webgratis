"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { appToast } from "@/lib/toast";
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

type PageData = {
  id: number;
  title: string;
};

interface SaveTemplateDialogProps {
  page: PageData | null;
  isOpen: boolean;
  onClose: () => void;
}

export function SaveTemplateDialog({ page, isOpen, onClose }: SaveTemplateDialogProps) {
  const router = useRouter();
  const [description, setDescription] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setDescription("");
    }
  }, [isOpen]);

  async function handleSubmit() {
    if (!page) return;
    setPending(true);
    try {
      const original = await api<{
        title: string;
        slug: string;
        html?: string;
        domainId?: number | null;
        metaPixelId?: string | null;
      }>(`/api/pages/${page.id}`);

      if (!original) {
        appToast.error("Halaman tidak ditemukan");
        return;
      }

      let newSlug = `${original.slug}-template`;
      let counter = 1;
      while (true) {
        const res = await fetch("/api/pages", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: original.title,
            slug: newSlug,
            html: original.html,
            domainId: original.domainId,
            metaPixelId: original.metaPixelId,
            isTemplate: true,
            description: description || null,
          }),
        });

        if (res.ok) {
          appToast.success("Disimpan sebagai template");
          onClose();
          router.refresh();
          return;
        }

        if (res.status !== 409) {
          const err = await res.json().catch(() => ({ error: "Gagal menyimpan template" }));
          appToast.error(err.error);
          return;
        }

        counter++;
        newSlug = `${original.slug}-template-${counter}`;
      }
    } catch (err) {
      appToast.error(err instanceof Error ? err.message : "Gagal menyimpan template");
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Simpan sebagai Template</DialogTitle>
          <DialogDescription>
            Halaman &ldquo;{page?.title}&rdquo; akan tersedia sebagai template untuk semua user.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-1.5 py-2">
          <label className="text-xs font-medium text-foreground">Deskripsi (opsional)</label>
          <Input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Jelaskan template ini..."
            disabled={pending}
          />
        </div>
        <DialogFooter>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClose}
            disabled={pending}
          >
            Batal
          </Button>
          <Button onClick={handleSubmit} disabled={pending}>
            {pending ? "Menyimpan..." : "Simpan"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
