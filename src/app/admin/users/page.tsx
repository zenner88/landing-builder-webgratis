import { api } from "@/lib/api";
import { UsersClient } from "./users-client";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  type UserData = { id: number; displayName: string; email: string; superadmin: boolean; createdAt: string };
  const users = await api<UserData[]>("/api/users");

  return (
    <div className="flex-1 space-y-6 p-6 md:p-10 max-w-6xl mx-auto w-full">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Users
          </h1>
          <p className="text-sm text-muted-foreground">
            Kelola pengguna yang dapat mengakses konsol administrator.
          </p>
        </div>
      </div>
      <UsersClient initialUsers={users} />
    </div>
  );
}
