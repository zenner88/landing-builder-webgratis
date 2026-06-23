import { redirect } from "next/navigation";
import { getCurrentSession } from "@/backend/utils/auth";
import { getGroups } from "@/backend/modules/groups/groups.service";
import { UsersClient } from "./users-client";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/admin/login");
  if (!session.superadmin) redirect("/admin");

  type UserData = {
    id: number;
    displayName: string;
    email: string;
    superadmin: boolean;
    groupId: string | null;
    group: { id: string; name: string; key: string } | null;
    createdAt: string | Date;
  };
  const { api } = await import("@/lib/api");
  const users = (await api<UserData[]>("/api/users")).map((u) => ({
    ...u,
    createdAt: u.createdAt instanceof Date ? u.createdAt.toISOString() : u.createdAt,
  }));
  const groups = await getGroups();

  return <UsersClient initialUsers={users} groups={groups} />;
}
