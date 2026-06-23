import { redirect } from "next/navigation";
import { getCurrentSession } from "@/backend/utils/auth";
import { getGroups } from "@/backend/modules/groups/groups.service";
import { getUsers } from "@/backend/modules/users/users.service";
import { UsersClient } from "./users-client";
import { toActor, MODULES, isModuleVisible } from "@/backend/utils/permissions";
import { findManyDomains } from "@/backend/modules/domains/domains.repository";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/admin/login");

  const actor = toActor(session, session.permissions);
  if (!isModuleVisible(actor, MODULES.USERS)) redirect("/admin");

  const [users, groups, domains] = await Promise.all([
    getUsers(),
    getGroups(),
    findManyDomains(),
  ]);

  const normalizedUsers = users.map((u) => ({
    ...u,
    createdAt: u.createdAt instanceof Date ? u.createdAt.toISOString() : u.createdAt,
    domains: u.domains.map((d) => ({ id: d.id, host: d.host })),
  }));

  const normalizedDomains = domains.map((d) => ({
    id: d.id,
    host: d.host,
  }));

  return <UsersClient initialUsers={normalizedUsers} groups={groups} domains={normalizedDomains} />;
}
