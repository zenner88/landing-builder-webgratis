"use client";

import { useState } from "react";
import Link from "next/link";
import { Search, ExternalLink, Pencil, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { DeletePageButton } from "./delete-page-button";

type PageData = {
  id: string;
  slug: string;
  title: string;
  published: boolean;
  updatedAt: string; // serialized Date
};

type Props = {
  initialPages: PageData[];
};

export function PagesListClient({ initialPages }: Props) {
  const [search, setSearch] = useState("");

  const filteredPages = initialPages.filter((p) =>
    p.title.toLowerCase().includes(search.toLowerCase()) ||
    p.slug.toLowerCase().includes(search.toLowerCase())
  );

  function formatDate(dStr: string) {
    return new Date(dStr).toLocaleString("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  }

  return (
    <div className="space-y-6">
      {/* Search and Action Bar */}
      <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-center justify-between bg-white dark:bg-zinc-900 p-4 rounded-xl border border-zinc-200/80 dark:border-zinc-800 shadow-sm">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
          <Input
            placeholder="Cari berdasarkan judul atau slug..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 bg-zinc-50/50 dark:bg-zinc-950/50 border-zinc-200/80 focus-visible:ring-violet-600 transition-all text-sm"
          />
        </div>
        <div className="text-xs text-zinc-500 font-medium self-center px-1">
          Menampilkan {filteredPages.length} dari {initialPages.length} Halaman
        </div>
      </div>

      {filteredPages.length === 0 ? (
        <Card className="border-dashed border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center space-y-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-400">
              <Search className="h-6 w-6" />
            </div>
            <div className="space-y-1 max-w-sm">
              <CardTitle className="text-base font-bold">Halaman tidak ditemukan</CardTitle>
              <CardDescription className="text-xs text-zinc-500">
                Tidak ada landing page yang cocok dengan pencarian &quot;{search}&quot;. Coba kata kunci lain atau buat halaman baru.
              </CardDescription>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm overflow-hidden">
          <CardContent className="p-0 divide-y divide-zinc-100 dark:divide-zinc-800">
            {filteredPages.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-4 p-5 hover:bg-zinc-50/50 dark:hover:bg-zinc-900/10 transition-colors"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <p className="truncate font-semibold text-sm text-zinc-950 dark:text-white">{p.title}</p>
                    {p.published ? (
                      <Badge className="bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 border border-emerald-200/50 dark:border-emerald-800/30 hover:bg-emerald-50/80 shadow-none text-[10px] font-medium flex items-center gap-1.5 py-0 px-2 h-5">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                        Published
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border border-zinc-200/40 dark:border-zinc-800/40 shadow-none text-[10px] font-medium flex items-center gap-1.5 shrink-0 py-0 px-2 h-5">
                        <span className="h-1.5 w-1.5 rounded-full bg-zinc-400 shrink-0" />
                        Draft
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-zinc-500 flex-wrap">
                    <span className="font-mono bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 rounded text-[10px] text-zinc-700 dark:text-zinc-300">
                      /p/{p.slug}
                    </span>
                    <span>&bull;</span>
                    <span className="flex items-center gap-1 text-[11px]">
                      <Calendar className="h-3.5 w-3.5 shrink-0" /> Diperbarui {formatDate(p.updatedAt)}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  {p.published ? (
                    <Button asChild variant="ghost" size="sm" className="h-9 px-3 text-xs text-zinc-600 hover:text-violet-600 dark:text-zinc-400 dark:hover:text-violet-400">
                      <a href={`/p/${p.slug}`} target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="mr-1.5 h-3.5 w-3.5" /> Lihat Publik
                      </a>
                    </Button>
                  ) : null}
                  <Button asChild variant="outline" size="sm" className="h-9 px-3 text-xs border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50">
                    <Link href={`/admin/pages/${p.id}/edit`}>
                      <Pencil className="mr-1.5 h-3.5 w-3.5" /> Edit
                    </Link>
                  </Button>
                  <DeletePageButton id={p.id} title={p.title} />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
