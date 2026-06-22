"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";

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
      const res = await fetch(`/api/pages/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error ?? "Gagal menghapus");
        return;
      }
      router.refresh();
    });
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="h-9 px-3 text-xs text-zinc-500 hover:bg-destructive/10 hover:text-destructive dark:text-zinc-400 dark:hover:bg-destructive/20 transition-colors"
      onClick={handleDelete}
      disabled={pending}
    >
      <Trash2 className="mr-1.5 h-3.5 w-3.5" />
      {pending ? "Hapus..." : error ? "Gagal" : "Hapus"}
    </Button>
  );
}
