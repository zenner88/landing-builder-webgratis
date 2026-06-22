import Link from "next/link";
import { Globe, Layers, Edit3, ArrowRight, Calendar } from "lucide-react";

import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import { CreatePageDialog } from "@/components/create-page-dialog";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

function formatDate(d: Date) {
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default async function AdminDashboard() {
  const [total, published, draft, recentPages] = await Promise.all([
    prisma.page.count(),
    prisma.page.count({ where: { published: true } }),
    prisma.page.count({ where: { published: false } }),
    prisma.page.findMany({
      take: 3,
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        slug: true,
        title: true,
        published: true,
        updatedAt: true,
      },
    }),
  ]);

  return (
    <div className="space-y-8 p-6 md:p-10 max-w-7xl mx-auto w-full">
      {/* Top Welcome Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-2">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">Dashboard Overview</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Selamat datang kembali. Kelola dan buat landing page promosi Anda dengan mudah.
          </p>
        </div>
        <CreatePageDialog triggerClassName="bg-violet-600 hover:bg-violet-700 text-white shadow-md shadow-violet-600/10" />
      </div>

      {/* Grid Stats Cards */}
      <div className="grid gap-6 sm:grid-cols-3">
        {/* Total Pages */}
        <Card className="relative overflow-hidden border-zinc-200/80 dark:border-zinc-800 shadow-sm hover:shadow-md transition-shadow bg-white dark:bg-zinc-900">
          <div className="absolute top-0 left-0 w-full h-[3px] bg-indigo-500" />
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardDescription className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Total Halaman</CardDescription>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400">
              <Layers className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold tracking-tight text-zinc-950 dark:text-white">{total}</div>
            <p className="text-[10px] text-zinc-400 mt-1">Halaman yang terdaftar di database</p>
          </CardContent>
        </Card>

        {/* Published Pages */}
        <Card className="relative overflow-hidden border-zinc-200/80 dark:border-zinc-800 shadow-sm hover:shadow-md transition-shadow bg-white dark:bg-zinc-900">
          <div className="absolute top-0 left-0 w-full h-[3px] bg-emerald-500" />
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardDescription className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Published</CardDescription>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400">
              <Globe className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold tracking-tight text-zinc-950 dark:text-white">{published}</div>
            <p className="text-[10px] text-zinc-400 mt-1">Halaman aktif dan dapat diakses publik</p>
          </CardContent>
        </Card>

        {/* Draft Pages */}
        <Card className="relative overflow-hidden border-zinc-200/80 dark:border-zinc-800 shadow-sm hover:shadow-md transition-shadow bg-white dark:bg-zinc-900">
          <div className="absolute top-0 left-0 w-full h-[3px] bg-amber-500" />
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardDescription className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Drafts</CardDescription>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400">
              <Edit3 className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold tracking-tight text-zinc-950 dark:text-white">{draft}</div>
            <p className="text-[10px] text-zinc-400 mt-1">Dalam proses editing / arsip</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-12">
        {/* Recent Pages Section */}
        <Card className="md:col-span-8 border-zinc-200/80 dark:border-zinc-800 shadow-sm bg-white dark:bg-zinc-900">
          <CardHeader className="flex flex-row items-center justify-between pb-4">
            <div>
              <CardTitle className="text-lg font-bold">Aktivitas Terkini</CardTitle>
              <CardDescription className="text-xs text-zinc-500">Halaman yang terakhir kali diperbarui</CardDescription>
            </div>
            <Button asChild variant="ghost" size="sm" className="text-violet-600 dark:text-violet-400 hover:text-violet-750">
              <Link href="/admin/pages" className="text-xs font-medium flex items-center">
                Lihat semua <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="px-2">
            {recentPages.length === 0 ? (
              <div className="text-center py-10 text-sm text-zinc-500">
                Belum ada halaman yang dibuat. Klik tombol &quot;New page&quot; untuk memulai.
              </div>
            ) : (
              <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {recentPages.map((page) => (
                  <div key={page.id} className="flex items-center justify-between p-4 hover:bg-zinc-50/50 dark:hover:bg-zinc-900/30 rounded-lg transition-colors">
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-zinc-950 dark:text-white">{page.title}</p>
                      <div className="flex items-center gap-2 text-xs text-zinc-500">
                        <span className="font-mono bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 rounded text-[10px] text-zinc-700 dark:text-zinc-300">
                          /p/{page.slug}
                        </span>
                        <span>&bull;</span>
                        <span className="flex items-center gap-1 text-[11px]">
                          <Calendar className="h-3 w-3" /> {formatDate(page.updatedAt)}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {page.published ? (
                        <Badge className="bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 border border-emerald-200/50 dark:border-emerald-800/30 hover:bg-emerald-50 shadow-none text-[10px] font-medium">
                          Published
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border border-zinc-200/40 dark:border-zinc-800/40 shadow-none text-[10px] font-medium">
                          Draft
                        </Badge>
                      )}
                      <Button asChild variant="outline" size="sm" className="h-8 text-xs">
                        <Link href={`/admin/pages/${page.id}/edit`}>Edit</Link>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Links / Guide Panel */}
        <Card className="md:col-span-4 border-zinc-200/80 dark:border-zinc-800 shadow-sm bg-gradient-to-br from-white to-zinc-50/50 dark:from-zinc-950 dark:to-zinc-900/10">
          <CardHeader>
            <CardTitle className="text-lg font-bold">Panduan Ringkas</CardTitle>
            <CardDescription className="text-xs">Informasi rute & editor visual</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-xs text-zinc-600 dark:text-zinc-400">
            <div className="space-y-1.5 p-3 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-100 dark:border-zinc-900">
              <span className="font-semibold text-zinc-900 dark:text-white">1. Pembuatan Halaman</span>
              <p className="leading-relaxed">Klik tombol &quot;New page&quot;, isi Judul &amp; Slug. Slug ini akan menjadi alamat publik landing page Anda.</p>
            </div>
            
            <div className="space-y-1.5 p-3 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-100 dark:border-zinc-900">
              <span className="font-semibold text-zinc-900 dark:text-white">2. Alamat Publik</span>
              <p className="leading-relaxed">Landing page yang dipublikasikan akan mengikuti pola rute: <code className="bg-zinc-100 dark:bg-zinc-800 px-1 py-0.5 rounded text-[10px] text-zinc-900 dark:text-white font-mono">/p/[slug]</code></p>
            </div>

            <div className="space-y-1.5 p-3 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-100 dark:border-zinc-900">
              <span className="font-semibold text-zinc-900 dark:text-white">3. Editor Visual GrapesJS</span>
              <p className="leading-relaxed">Gunakan template blok (seperti Flowbite, Tailblocks, dll.) untuk menyusun visual. Sistem secara otomatis melakukan penyimpanan.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
