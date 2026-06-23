import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ChevronLeft, ExternalLink } from "lucide-react";

import { Button } from "@/components/ui/button";
import { buildPublicPageHref, buildPublicPageLabel } from "@/lib/public-page";
import { PageActions } from "./editor-shell";
import { DestackEditor } from "./destack-editor";
import { getCurrentSession } from "@/backend/utils/auth";
import { toActor } from "@/backend/utils/permissions";
import { canManageDomains } from "@/backend/modules/domains/domains.service";
import { findManyDomains, findDomainsByIds, findAssignedDomainIdsByUserId } from "@/backend/modules/domains/domains.repository";

export const dynamic = "force-dynamic";

export default async function EditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const session = await getCurrentSession();
  if (!session) redirect("/admin/login");

  const actor = toActor(session, session.permissions);
  const { getPageById } = await import("@/backend/modules/pages/pages.service");
  const page = await getPageById(Number(id), actor);
  if (!page) notFound();

  const domainIds = actor ? await findAssignedDomainIdsByUserId(actor.userId) : [];
  const domains = canManageDomains(actor)
    ? await findManyDomains()
    : (actor ? await findDomainsByIds(domainIds) : []);

  const normalizedDomains = domains.map((d) => ({
    id: d.id,
    host: d.host,
  }));

  return (
    <div className="flex h-screen flex-col bg-background">
      <div className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-border bg-card px-4 md:px-6">
        <div className="flex items-center gap-3">
          <Button asChild variant="ghost" size="sm">
            <Link href="/admin/pages">
              <ChevronLeft className="mr-1.5 h-4 w-4" /> Kembali
            </Link>
          </Button>
          <div className="w-[1px] h-6 bg-border hidden sm:block" />
          <div className="min-w-0">
            <p className="text-sm font-extrabold text-foreground truncate max-w-[150px] sm:max-w-xs">{page.title}</p>
            <p className="text-[10px] text-muted-foreground font-mono tracking-tight truncate mt-0.5">
              {buildPublicPageLabel(page.slug, page.domain?.host)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {page.published ? (
            <Button
              asChild
              variant="outline"
              size="sm"
              title={page.domain ? `Hanya dapat diakses melalui domain: ${page.domain.host}` : "Dapat diakses dari semua host"}
            >
              <a href={buildPublicPageHref(page.slug, page.domain?.host)} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="mr-1.5 h-3.5 w-3.5" /> View Page
              </a>
            </Button>
          ) : null}
          <PageActions id={page.id} published={page.published} domainId={page.domainId} domains={normalizedDomains} />
        </div>
      </div>

      <div className="relative flex-1 overflow-hidden bg-background">
        <DestackEditor pageId={page.id} slug={page.slug} />
      </div>
    </div>
  );
}
