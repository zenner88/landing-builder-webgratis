import { notFound, redirect } from "next/navigation";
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
    <div className="h-screen w-screen overflow-hidden bg-background">
      <DestackEditor
        pageId={page.id}
        slug={page.slug}
        pageData={page}
        domains={normalizedDomains}
      />
    </div>
  );
}
