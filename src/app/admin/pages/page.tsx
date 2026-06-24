import { redirect } from "next/navigation";
import { PagesListClient } from "./pages-list-client";
import { CreatePageDialog } from "./create-page-dialog";
import { getCurrentSession } from "@/backend/utils/auth";
import { getPages } from "@/backend/modules/pages/pages.service";
import {
  toActor,
  canUsePermission,
  MODULES,
  PERMISSIONS,
  isModuleVisible,
} from "@/backend/utils/permissions";
import { canManageDomains } from "@/backend/modules/domains/domains.service";
import { findManyDomains, findDomainsByIds, findAssignedDomainIdsByUserId } from "@/backend/modules/domains/domains.repository";

export const dynamic = "force-dynamic";

export default async function PagesList() {
  const session = await getCurrentSession();
  if (!session) redirect("/admin/login");

  const actor = toActor(session, session.permissions);
  if (!isModuleVisible(actor, MODULES.PAGES)) redirect("/admin");

  const hasFullDomainAccess = canManageDomains(actor);
  const pages = await getPages(hasFullDomainAccess ? undefined : session.userId);
  const canManageTemplates = actor ? canUsePermission(actor, PERMISSIONS.TEMPLATES_CREATE) : false;

  const domainIds = actor ? await findAssignedDomainIdsByUserId(actor.userId) : [];
  const domains = hasFullDomainAccess
    ? await findManyDomains()
    : (actor ? await findDomainsByIds(domainIds) : []);

  const normalizedPages = pages.map((p) => ({
    ...p,
    updatedAt: p.updatedAt instanceof Date ? p.updatedAt.toISOString() : p.updatedAt,
  }));

  const normalizedDomains = domains.map((d) => ({
    id: d.id,
    host: d.host,
  }));

  return (
    <div className="flex-1 space-y-6 p-6 md:p-10 max-w-6xl mx-auto w-full">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Pages
          </h1>
          <p className="text-sm text-muted-foreground">
            Kelola landing page Anda.
          </p>
        </div>
        <CreatePageDialog domains={normalizedDomains} />
      </div>

      <PagesListClient
        initialPages={normalizedPages}
        domains={normalizedDomains}
        canManageTemplates={canManageTemplates}
      />
    </div>
  );
}
