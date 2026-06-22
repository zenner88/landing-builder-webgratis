import { api } from "@/lib/api";
import { UsersClient } from "./users-client";

export const dynamic = "force-dynamic";

type UserData = {
  id: number;
  displayName: string;
  email: string;
  superadmin: boolean;
  createdAt: string;
};

export default async function UsersPage() {
  const users = await api<UserData[]>("/api/users");

  return (
    <div className="space-y-6 p-6 md:p-10 max-w-7xl mx-auto w-full">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">
            User Management
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Kelola pengguna yang dapat mengakses konsol administrator.
          </p>
        </div>
      </div>
      <UsersClient initialUsers={users} />
    </div>
  );
}
