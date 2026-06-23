"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2, Loader2 } from "lucide-react";

import { api } from "@/lib/api";
import { appToast } from "@/lib/toast";
import { confirmModal } from "@/lib/confirm-modal";
import { Button } from "@/components/ui/button";

export function DeletePageButton({ id, title }: { id: string; title: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function handleDelete() {
    startTransition(async () => {
      const confirmed = await confirmModal(`Hapus "${title}"? Tindakan ini tidak dapat dibatalkan.`, {
        title: "Hapus Halaman",
        confirmText: "Hapus",
        cancelText: "Batal",
        destructive: true,
      });
      if (!confirmed) return;

      try {
        await api(`/api/pages/${id}`, { method: "DELETE" });
        appToast.success(`Halaman "${title}" dihapus`);
        router.refresh();
      } catch (err) {
        appToast.error(err instanceof Error ? err.message : "Gagal menghapus halaman");
      }
    });
  }

  return (
    <Button
      type="button"
      variant="destructive"
      size="sm"
      onClick={handleDelete}
      disabled={pending}
    >
      {pending ? (
        <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
      ) : (
        <Trash2 className="mr-1.5 h-3.5 w-3.5" />
      )}
      Hapus
    </Button>
  );
}
