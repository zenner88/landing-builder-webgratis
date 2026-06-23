import Link from "next/link";
import { ArrowRight, Calendar, FileText, Globe, FileEdit } from "lucide-react";

import { Button } from "@/components/ui/button";
import { CreatePageDialog } from "./pages/create-page-dialog";
import { Badge } from "@/components/ui/badge";
import { getCurrentSession } from "@/backend/utils/auth";
import { getPageStats } from "@/backend/modules/pages/pages.service";
import { buildPublicPageLabel } from "@/lib/public-page";
import { redirect } from "next/navigation";
import { toActor } from "@/backend/utils/permissions";
import { canManageDomains } from "@/backend/modules/domains/domains.service";
import { findManyDomains, findDomainsByIds, findAssignedDomainIdsByUserId } from "@/backend/modules/domains/domains.repository";

export const dynamic = "force-dynamic";

function formatDate(d: Date | string) {
  return new Date(d).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

type RecentPage = {
  id: number;
  slug: string;
  title: string;
  published: boolean;
  updatedAt: Date;
  domainId: number | null;
  domain: {
    id: number;
    host: string;
  } | null;
};

export default async function AdminDashboard() {
  const session = await getCurrentSession();
  if (!session) redirect("/admin/login");

  const actor = toActor(session, session.permissions);
  const hasFullDomainAccess = canManageDomains(actor);
  const stats = await getPageStats(hasFullDomainAccess ? undefined : session.userId);

  const domainIds = actor ? await findAssignedDomainIdsByUserId(actor.userId) : [];
  const domains = hasFullDomainAccess
    ? await findManyDomains()
    : (actor ? await findDomainsByIds(domainIds) : []);

  const normalizedDomains = domains.map((d) => ({
    id: d.id,
    host: d.host,
  }));

  const recentPages: RecentPage[] = stats.recentPages.map((p) => ({
    ...p,
    updatedAt: p.updatedAt instanceof Date ? p.updatedAt : new Date(p.updatedAt),
  }));

  return (
    <div className="flex-1 space-y-8 p-6 md:p-10 max-w-6xl mx-auto w-full">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Dashboard
          </h1>
          <p className="text-sm text-muted-foreground">
            Overview halaman landing Anda.
          </p>
        </div>
        <CreatePageDialog domains={normalizedDomains} />
      </div>

      {/* Stats Section */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="border border-border bg-card rounded-lg p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-muted-foreground">Total Halaman</span>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="text-2xl font-semibold text-foreground">{stats.total}</div>
        </div>

        <div className="border border-border bg-card rounded-lg p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-muted-foreground">Published</span>
            <Globe className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="text-2xl font-semibold text-emerald-600 dark:text-emerald-400">{stats.published}</div>
        </div>

        <div className="border border-border bg-card rounded-lg p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-muted-foreground">Draft</span>
            <FileEdit className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="text-2xl font-semibold text-amber-600 dark:text-amber-400">{stats.draft}</div>
        </div>
      </div>

      {/* Recent Pages */}
      <div className="border border-border bg-card rounded-lg overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <div>
            <h2 className="text-sm font-medium text-foreground">Aktivitas Terkini</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Halaman yang terakhir diperbarui</p>
          </div>
          <Button asChild variant="ghost" size="sm">
            <Link href="/admin/pages" className="flex items-center gap-1">
              Lihat semua <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
        <div>
          {stats.recentPages.length === 0 ? (
            <div className="text-center py-16 text-sm text-muted-foreground">
              Belum ada halaman. Buat halaman baru untuk memulai.
            </div>
          ) : (
            <div className="divide-y divide-border">
              {recentPages.map((page) => (
                <div key={page.id} className="flex items-center justify-between px-5 py-3.5 hover:bg-muted/30 transition-colors">
                  <div className="space-y-1 min-w-0 pr-4">
                    <div className="flex items-center gap-2.5">
                      <p className="text-sm font-medium text-foreground truncate">{page.title}</p>
                      {page.published ? (
                        <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 text-[10px] font-medium px-2 py-0.5 rounded-full h-auto">
                          Published
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="text-[10px] font-medium px-2 py-0.5 rounded-full h-auto">
                          Draft
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground flex-wrap">
                      <span className="font-mono text-[11px]">{buildPublicPageLabel(page.slug, page.domain?.host)}</span>
                      <span className="text-muted-foreground/40">|</span>
                      {page.domain ? (
                        <Badge variant="outline" className="text-[10px] font-medium border-border/80 px-2 py-0 h-auto flex items-center gap-1">
                          <Globe className="h-2.5 w-2.5 text-muted-foreground" />
                          {page.domain.host}
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-[10px] font-medium border-border/80 bg-muted/30 px-2 py-0 h-auto">
                          Global
                        </Badge>
                      )}
                      <span className="text-muted-foreground/40">|</span>
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" /> {formatDate(page.updatedAt)}
                      </span>
                    </div>
                  </div>
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/admin/pages/${page.id}/edit`}>Edit</Link>
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
