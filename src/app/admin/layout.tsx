import type { Metadata } from "next";
import Link from "next/link";
import { LayoutDashboard, FileText, Globe } from "lucide-react";
import { AdminNav } from "./admin-nav";
import { LogoutButton } from "./logout-button";
import { getCurrentSession } from "@/backend/utils/auth";

export const metadata: Metadata = {
  title: "Admin | Landing Builder",
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentSession();

  return (
    <div className="flex min-h-screen flex-col md:flex-row bg-zinc-50/40 dark:bg-zinc-950/20">
      {/* Mobile Top Navigation */}
      <header className="flex h-14 items-center justify-between border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-4 md:hidden shrink-0">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-600 text-white shrink-0">
            <Globe className="h-4 w-4" />
          </div>
          <span className="font-bold text-sm text-zinc-900 dark:text-white">Landing Builder</span>
        </div>
        <div className="flex items-center gap-1">
          <Link 
            href="/admin" 
            className="p-2 rounded-md text-zinc-500 hover:bg-zinc-100 hover:text-violet-600 dark:text-zinc-400 dark:hover:bg-zinc-800"
            title="Dashboard"
          >
            <LayoutDashboard className="h-4 w-4" />
          </Link>
          <Link 
            href="/admin/pages" 
            className="p-2 rounded-md text-zinc-500 hover:bg-zinc-100 hover:text-violet-600 dark:text-zinc-400 dark:hover:bg-zinc-800"
            title="Pages"
          >
            <FileText className="h-4 w-4" />
          </Link>
          <div className="w-[1px] h-4 bg-zinc-200 dark:bg-zinc-800 mx-1" />
          <LogoutButton isMobile />
        </div>
      </header>

      {/* Sidebar navigation */}
      <AdminNav user={user} />

      {/* Main content area */}
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}
