import { redirect } from "next/navigation";
import { getCurrentSession } from "@/backend/utils/auth";
import { getGroups } from "@/backend/modules/groups/groups.service";
import { getUsers } from "@/backend/modules/users/users.service";
import { UsersClient } from "./users-client";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/admin/login");
  if (!session.superadmin) redirect("/admin");

  const [users, groups] = await Promise.all([getUsers(), getGroups()]);
  const normalizedUsers = users.map((u) => ({
    ...u,
    createdAt: u.createdAt instanceof Date ? u.createdAt.toISOString() : u.createdAt,
  }));

  return <UsersClient initialUsers={normalizedUsers} groups={groups} />;
}
