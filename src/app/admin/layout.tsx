import type { Metadata } from "next";

import { AdminNav } from "./admin-nav";

export const metadata: Metadata = {
  title: "Admin | Landing Builder",
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <AdminNav />
      <main className="flex-1">{children}</main>
    </div>
  );
}
