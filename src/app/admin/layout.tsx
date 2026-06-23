import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminShell } from "./admin-shell";
import { getCurrentSession } from "@/backend/utils/auth";

export const metadata: Metadata = {
  title: "Admin | Landing Builder",
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/admin/login");
  }

  return (
    <AdminShell user={session}>
      {children}
    </AdminShell>
  );
}
