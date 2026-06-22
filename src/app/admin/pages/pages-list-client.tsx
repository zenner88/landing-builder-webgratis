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
  updatedAt: string | Date;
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

  function formatDate(dStr: string | Date) {
    return new Date(dStr).toLocaleString("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  }

  return (
    <div className="space-y-6">
      {/* Search and Action Bar */}
      <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-center justify-between bg-card p-4 rounded-lg border border-border">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Cari berdasarkan judul atau slug..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 bg-background border border-input focus-visible:ring-ring/20 focus-visible:border-ring transition-all text-sm h-10 rounded-md"
          />
        </div>
        <div className="text-xs text-muted-foreground font-medium self-center px-1">
          {filteredPages.length} dari {initialPages.length} halaman
        </div>
      </div>

      {filteredPages.length === 0 ? (
        <Card className="border-dashed border-border bg-card">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center space-y-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-muted text-muted-foreground border border-border">
              <Search className="h-5 w-5" />
            </div>
            <div className="space-y-1.5 max-w-sm">
              <CardTitle className="text-sm font-medium text-foreground">Halaman tidak ditemukan</CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Tidak ada landing page yang cocok dengan pencarian &quot;{search}&quot;. Coba kata kunci lain atau buat halaman baru.
              </CardDescription>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="border border-border bg-card overflow-hidden">
          <CardContent className="p-0 divide-y divide-border">
            {filteredPages.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-4 p-4 hover:bg-muted/30 transition-colors"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <p className="truncate font-medium text-sm text-foreground">{p.title}</p>
                    {p.published ? (
                      <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 text-[10px] font-medium px-2 py-0.5 rounded-full h-auto">
                        Published
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="text-[10px] font-medium px-2 py-0.5 rounded-full h-auto">
                        Draft
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="font-mono text-[11px]">/p/{p.slug}</span>
                    <span className="text-muted-foreground/30">|</span>
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3 w-3 text-muted-foreground" /> {formatDate(p.updatedAt)}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  {p.published ? (
                    <Button asChild variant="ghost" size="sm">
                      <a href={`/p/${p.slug}`} target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="mr-1 h-3 w-3" /> Lihat
                      </a>
                    </Button>
                  ) : null}
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/admin/pages/${p.id}/edit`}>
                      <Pencil className="mr-1 h-3 w-3" /> Edit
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
