import { redirect } from "next/navigation";
import { getCurrentSession } from "@/backend/utils/auth";
import { getDomains } from "@/backend/modules/domains/domains.service";
import { DomainsClient } from "./domains-client";
import { toActor, MODULES, isModuleVisible } from "@/backend/utils/permissions";

export const dynamic = "force-dynamic";

export default async function DomainsPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/admin/login");

  const actor = toActor(session, session.permissions);
  if (!isModuleVisible(actor, MODULES.DOMAINS)) redirect("/admin");

  try {
    const domains = await getDomains(actor);
    const normalizedDomains = domains.map((d) => ({
      ...d,
      createdAt: d.createdAt instanceof Date ? d.createdAt.toISOString() : d.createdAt,
      updatedAt: d.updatedAt instanceof Date ? d.updatedAt.toISOString() : d.updatedAt,
    }));
    return <DomainsClient initialDomains={normalizedDomains} />;
  } catch {
    redirect("/admin");
  }
}
