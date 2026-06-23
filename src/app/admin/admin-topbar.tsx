"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { cn } from "@/lib/utils";

interface AdminTopbarProps {
  onSidebarToggle: () => void;
}

export function AdminTopbar({ onSidebarToggle }: AdminTopbarProps) {
  const pathname = usePathname();
  const breadcrumbItems = React.useMemo(() => {
    const segments = pathname ? pathname.split("/").filter(Boolean) : [];
    const resolvedSegments = segments.map((seg) => {
      if (seg === "admin") return "Admin";
      if (seg === "pages") return "Pages";
      if (seg === "media") return "Media";
      if (seg === "users") return "Users";
      if (seg === "edit") return "Edit";
      return seg.charAt(0).toUpperCase() + seg.slice(1);
    });

    if (resolvedSegments.length === 1 && resolvedSegments[0] === "Admin") {
      return ["Dashboard"];
    }

    return resolvedSegments.slice(1);
  }, [pathname]);

  return (
    <header className="sticky top-0 z-10 h-14 bg-card border-b border-border px-5 flex items-center justify-between shrink-0">
      <div className="flex items-center gap-3">
        {/* Mobile Toggle Button */}
        <button
          onClick={onSidebarToggle}
          className="p-1.5 -ml-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded-md transition-all md:hidden cursor-pointer"
          title="Open Menu"
        >
          <Menu className="h-4 w-4" />
        </button>

        {/* Breadcrumb for desktop */}
        <div className="hidden md:flex items-center gap-1.5 text-sm leading-none">
          {breadcrumbItems.map((item, idx) => {
            const isLast = idx === breadcrumbItems.length - 1;
            return (
              <React.Fragment key={idx}>
                {idx > 0 && <span className="text-muted-foreground/40">/</span>}
                <span className={cn(isLast ? "text-foreground font-medium" : "text-muted-foreground")}>
                  {item}
                </span>
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </header>
  );
}
