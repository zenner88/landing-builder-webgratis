"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";

import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";

export function DeletePageButton({ id, title }: { id: string; title: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleDelete() {
    if (typeof window !== "undefined" && !window.confirm(`Hapus "${title}"?`)) {
      return;
    }

    setError(null);
    startTransition(async () => {
      try {
        await api(`/api/pages/${id}`, { method: "DELETE" });
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal menghapus");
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
      <Trash2 className="mr-1.5 h-3.5 w-3.5" />
      {pending ? "Hapus..." : error ? "Gagal" : "Hapus"}
    </Button>
  );
}
