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
      await api(`/api/pages/${page.id}`, {
        method: "PATCH",
        body: { isTemplate: true, description: description || null },
      });
      appToast.success("Disimpan sebagai template");
      onClose();
      router.refresh();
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
