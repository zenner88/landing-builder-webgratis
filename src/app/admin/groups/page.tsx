import { redirect } from "next/navigation";
import { getCurrentSession } from "@/backend/utils/auth";
import { getGroups, getPermissions } from "@/backend/modules/groups/groups.service";
import { GroupsClient } from "./groups-client";
import { toActor, MODULES, isModuleVisible } from "@/backend/utils/permissions";

export const dynamic = "force-dynamic";

export default async function GroupsPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/admin/login");

  const actor = toActor(session, session.permissions);
  if (!isModuleVisible(actor, MODULES.GROUPS)) redirect("/admin");

  const [groups, permissions] = await Promise.all([getGroups(), getPermissions()]);
  return <GroupsClient initialGroups={groups} permissions={permissions} />;
}
