"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, FileText, Users, Image, LayoutTemplate, ChevronLeft, ChevronRight, Shield, Globe } from "lucide-react";
import { cn } from "@/lib/utils";
import { LogoutButton } from "./logout-button";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { ModeToggle } from "@/components/mode-toggle";
import { isModuleVisible, MODULES, type ModuleId } from "@/backend/utils/permissions";

type CurrentUser = {
  userId: number;
  superadmin: boolean;
  displayName: string;
  email: string;
  permissions: ReadonlyArray<string>;
};

interface AdminNavProps {
  user: CurrentUser | null;
  isOpen: boolean;
  onToggle?: () => void;
}

type MenuItem = {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  moduleId?: ModuleId;
  superadminOnly?: boolean;
};

export function AdminNav({ user, isOpen, onToggle }: AdminNavProps) {
  const pathname = usePathname();

  const initials = user
    ? user.displayName
        .split(" ")
        .map((w) => w[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "AD";

  const allMenuItems: MenuItem[] = [
    { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
    { href: "/admin/pages", label: "Pages", icon: FileText, moduleId: MODULES.PAGES },
    { href: "/admin/media", label: "Media", icon: Image, moduleId: MODULES.MEDIA },
    { href: "/admin/templates", label: "Templates", icon: LayoutTemplate, moduleId: MODULES.TEMPLATES },
    { href: "/admin/users", label: "Users", icon: Users, moduleId: MODULES.USERS, superadminOnly: true },
    { href: "/admin/groups", label: "Group Access", icon: Shield, moduleId: MODULES.GROUPS, superadminOnly: true },
  ];

  const actor = user
    ? { userId: user.userId, superadmin: user.superadmin, permissions: user.permissions }
    : null;

  const menuItems = allMenuItems.filter((item) => {
    if (item.superadminOnly && !user?.superadmin) return false;
    if (item.moduleId && !isModuleVisible(actor, item.moduleId)) return false;
    return true;
  });

  return (
    <aside
      className={cn(
        "hidden shrink-0 border-r border-border bg-card md:flex md:flex-col transition-all duration-300 relative h-full",
        isOpen ? "w-60" : "w-20"
      )}
    >
      {/* Toggle Button */}
      {onToggle && (
        <button
          onClick={onToggle}
          className="absolute top-5 -right-3 z-30 flex h-6 w-6 items-center justify-center rounded-full border border-border bg-background text-muted-foreground shadow-xs transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
        >
          {isOpen ? <ChevronLeft size={13} /> : <ChevronRight size={13} />}
        </button>
      )}

      {/* Header Logo */}
      <div className={cn("h-14 flex items-center border-b border-border transition-all duration-300", isOpen ? "px-5 gap-3" : "px-0 justify-center")}>
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shrink-0">
          <Globe className="h-4 w-4" />
        </div>
        <div
          className={cn(
            "flex flex-col min-w-0 transition-all duration-300",
            isOpen ? "opacity-100 w-auto" : "opacity-0 w-0 h-0 overflow-hidden"
          )}
        >
          <span className="font-bold text-sm text-foreground leading-tight tracking-tight">
            Landing Builder
          </span>
          <span className="text-[10px] font-medium text-muted-foreground tracking-wide">
            Admin Console
          </span>
        </div>
      </div>

      {/* Menu Navigation */}
      <nav className={cn("flex-grow space-y-0.5 transition-all duration-300", isOpen ? "p-3" : "p-3 flex flex-col items-center")}>
        {menuItems.map((item) => {
          const isActive = pathname
            ? pathname === item.href || (item.href !== "/admin" && pathname.startsWith(item.href))
            : false;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              title={!isOpen ? item.label : undefined}
              className={cn(
                "flex items-center rounded-lg transition-all group relative",
                isOpen ? "w-full px-3 py-2 gap-3 text-sm font-medium" : "h-9 w-9 justify-center p-0",
                isActive
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <Icon
                className={cn(
                  "h-4 w-4 shrink-0",
                  isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
                )}
              />
              <span
                className={cn(
                  "transition-all duration-300",
                  isOpen ? "opacity-100 w-auto" : "opacity-0 w-0 h-0 overflow-hidden"
                )}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>

      {/* User Footer Profile */}
      <div className={cn("border-t border-border bg-card transition-all duration-300", isOpen ? "p-3" : "p-3 flex justify-center")}>
        <Popover>
          <PopoverTrigger asChild>
            <button
              className={cn(
                "flex items-center hover:bg-muted rounded-lg cursor-pointer transition-all text-left focus:outline-none focus:ring-1 focus:ring-ring",
                isOpen ? "w-full px-2 py-1.5 gap-3" : "h-9 w-9 justify-center p-0"
              )}
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted text-foreground font-semibold text-sm shrink-0">
                {initials}
              </div>
              <div
                className={cn(
                  "flex-1 min-w-0 transition-all duration-300",
                  isOpen ? "opacity-100 w-auto" : "opacity-0 w-0 h-0 overflow-hidden"
                )}
              >
                <p className="text-sm font-medium text-foreground truncate">
                  {user?.displayName ?? "Administrator"}
                </p>
                <p className="text-xs text-muted-foreground truncate">
                  {user?.email ?? "admin@landingbuilder.com"}
                </p>
              </div>
            </button>
          </PopoverTrigger>
          <PopoverContent
            className="w-56 bg-card border border-border p-3 rounded-2xl shadow-xl"
            align={isOpen ? "center" : "start"}
            side={isOpen ? "top" : "right"}
            sideOffset={10}
          >
            <div className="px-2.5 py-2.5 border-b border-border/50 mb-3">
              <p className="text-xs font-bold text-foreground">
                {user?.displayName ?? "Admin Console"}
              </p>
              <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider mt-0.5">
                {user?.superadmin ? "Superadmin" : "User"}
              </p>
            </div>
            <div className="px-2 py-1 mb-3">
              <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest mb-2 px-0.5">
                Tampilan
              </p>
              <ModeToggle />
            </div>
            <div className="border-t border-border/50 pt-2">
              <LogoutButton />
            </div>
          </PopoverContent>
        </Popover>
      </div>
    </aside>
  );
}
