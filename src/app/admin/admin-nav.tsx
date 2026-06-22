import Link from "next/link";
import { LayoutDashboard, FileText } from "lucide-react";

import { LogoutButton } from "./logout-button";

export function AdminNav() {
  return (
    <aside className="hidden w-56 shrink-0 border-r bg-muted/30 md:flex md:flex-col">
      <div className="border-b p-4">
        <p className="text-sm font-semibold">Landing Builder</p>
        <p className="text-xs text-muted-foreground">Admin</p>
      </div>
      <nav className="flex-1 space-y-1 p-2 text-sm">
        <Link
          href="/admin"
          className="flex items-center gap-2 rounded-md px-3 py-2 hover:bg-accent"
        >
          <LayoutDashboard className="h-4 w-4" />
          Dashboard
        </Link>
        <Link
          href="/admin/pages"
          className="flex items-center gap-2 rounded-md px-3 py-2 hover:bg-accent"
        >
          <FileText className="h-4 w-4" />
          Pages
        </Link>
      </nav>
      <div className="border-t p-2">
        <LogoutButton />
      </div>
    </aside>
  );
}
