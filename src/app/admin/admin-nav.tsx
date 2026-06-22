"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, FileText, Globe, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { LogoutButton } from "./logout-button";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { ModeToggle } from "@/components/mode-toggle";

type CurrentUser = {
  userId: number;
  superadmin: boolean;
  displayName: string;
  email: string;
};

export function AdminNav({ user }: { user: CurrentUser | null }) {
  const pathname = usePathname();

  const initials = user
    ? user.displayName
        .split(" ")
        .map((w) => w[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "AD";

  const menuItems = [
    {
      href: "/admin",
      label: "Dashboard",
      icon: LayoutDashboard,
    },
    {
      href: "/admin/pages",
      label: "Pages",
      icon: FileText,
    },
    ...(user?.superadmin
      ? [
          {
            href: "/admin/users",
            label: "Users",
            icon: Users,
          },
        ]
      : []),
  ];

  return (
    <aside className="hidden w-64 shrink-0 border-r border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/50 md:flex md:flex-col">
      <div className="h-16 flex items-center px-6 border-b border-zinc-200 dark:border-zinc-800 gap-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-600 text-white shadow-md shadow-violet-600/10 shrink-0">
          <Globe className="h-4.5 w-4.5" />
        </div>
        <div className="flex flex-col min-w-0">
          <span className="font-bold text-zinc-900 dark:text-white leading-none tracking-tight">
            Landing Builder
          </span>
          <span className="text-[10px] font-medium text-zinc-500 tracking-wider uppercase mt-0.5">
            Admin Console
          </span>
        </div>
      </div>

      <nav className="flex-1 space-y-1 p-4">
        {menuItems.map((item) => {
          const isActive = pathname ? (pathname === item.href || (item.href !== "/admin" && pathname.startsWith(item.href))) : false;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all group relative",
                isActive
                  ? "bg-violet-50 dark:bg-violet-950/20 text-violet-600 dark:text-violet-400"
                  : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900 hover:text-zinc-900 dark:hover:text-zinc-200"
              )}
            >
              {isActive && (
                <div className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-violet-600" />
              )}
              <Icon className={cn(
                "h-4 w-4 shrink-0 transition-transform group-hover:scale-105",
                isActive ? "text-violet-600 dark:text-violet-400" : "text-zinc-400 dark:text-zinc-500 group-hover:text-zinc-600 dark:group-hover:text-zinc-400"
              )} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-zinc-200 dark:border-zinc-800 p-4 bg-zinc-50/80 dark:bg-zinc-950/80">
        <Popover>
          <PopoverTrigger asChild>
            <button className="flex items-center gap-3 px-2 py-1.5 hover:bg-zinc-200/50 dark:hover:bg-zinc-900/50 rounded-lg cursor-pointer transition-all w-full text-left focus:outline-none focus:ring-1 focus:ring-violet-600">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-100 dark:bg-violet-900/30 text-violet-600 dark:text-violet-400 font-semibold text-sm shrink-0 border border-violet-200/50 dark:border-violet-800/30">
                {initials}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-zinc-900 dark:text-white truncate">
                  {user?.displayName ?? "Administrator"}
                </p>
                <p className="text-[10px] text-zinc-500 truncate">
                  {user?.email ?? "admin@landingbuilder.com"}
                </p>
              </div>
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-52 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 p-1.5 rounded-lg shadow-lg" align="center" side="top" sideOffset={10}>
            <div className="px-2 py-1.5 border-b border-zinc-100 dark:border-zinc-900 mb-1.5">
              <p className="text-xs font-semibold text-zinc-900 dark:text-white">
                {user?.displayName ?? "Admin Console"}
              </p>
              <p className="text-[9px] text-zinc-500 truncate">
                {user?.superadmin ? "Superadmin" : "User"}
              </p>
            </div>
            {/* Theme switcher */}
            <div className="px-1.5 py-1 mb-1.5">
              <p className="text-[9px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider mb-1 px-0.5">Tampilan</p>
              <ModeToggle />
            </div>
            <div className="border-t border-zinc-100 dark:border-zinc-900 pt-1.5">
              <LogoutButton />
            </div>
          </PopoverContent>
        </Popover>
      </div>
    </aside>
  );
}
