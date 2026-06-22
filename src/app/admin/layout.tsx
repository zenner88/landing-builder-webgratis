import type { Metadata } from "next";
import { AdminShell } from "./admin-shell";
import { getCurrentSession } from "@/backend/utils/auth";

export const metadata: Metadata = {
  title: "Admin | Landing Builder",
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentSession();

  return (
    <AdminShell user={user}>
      {children}
    </AdminShell>
  );
}
