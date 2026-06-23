"use client";

import React, { useState, useEffect } from "react";
import { AdminNav } from "./admin-nav";
import { AdminTopbar } from "./admin-topbar";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";

type CurrentUser = {
  userId: number;
  superadmin: boolean;
  displayName: string;
  email: string;
  groupName?: string | null;
  permissions: ReadonlyArray<string>;
};

interface AdminShellProps {
  children: React.ReactNode;
  user: CurrentUser | null;
}

export function AdminShell({ children, user }: AdminShellProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  // Sync sidebar state with localStorage if in browser
  useEffect(() => {
    const saved = localStorage.getItem("admin-sidebar-open");
    if (saved !== null) {
      setIsSidebarOpen(saved === "true");
    }
  }, []);

  const handleToggleSidebar = () => {
    setIsSidebarOpen((prev) => {
      const next = !prev;
      localStorage.setItem("admin-sidebar-open", String(next));
      return next;
    });
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-background">
      {/* Desktop Sidebar */}
      <AdminNav user={user} isOpen={isSidebarOpen} onToggle={handleToggleSidebar} />

      {/* Mobile Drawer (Sheet) */}
      <Sheet open={isMobileOpen} onOpenChange={setIsMobileOpen}>
        <SheetContent side="left" className="p-0 w-60 border-r-0 bg-card" showCloseButton={false}>
          <SheetTitle className="sr-only">Navigasi Sidebar</SheetTitle>
          <SheetDescription className="sr-only">Menu navigasi perangkat mobile</SheetDescription>
          <AdminNav user={user} isOpen={true} />
        </SheetContent>
      </Sheet>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden bg-background">
        {/* Sticky Topbar */}
        <AdminTopbar onSidebarToggle={() => setIsMobileOpen(true)} />

        {/* Scrollable Page Body */}
        <div className="flex-grow overflow-y-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
