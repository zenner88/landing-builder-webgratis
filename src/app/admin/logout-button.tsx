"use client";

import { LogOut } from "lucide-react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type LogoutButtonProps = {
  isMobile?: boolean;
};

export function LogoutButton({ isMobile }: LogoutButtonProps) {
  return (
    <Button
      type="button"
      variant="ghost"
      size={isMobile ? "icon" : "sm"}
      className={cn(
        isMobile 
          ? "h-8 w-8 text-zinc-500 hover:text-destructive dark:text-zinc-400" 
          : "w-full justify-start text-zinc-600 dark:text-zinc-400 hover:bg-destructive/10 hover:text-destructive transition-colors"
      )}
      onClick={async () => {
        await api("/api/auth", { method: "DELETE" });
        window.location.href = "/admin/login";
      }}
      title="Sign out"
    >
      <LogOut className={cn("h-4 w-4", !isMobile && "mr-2")} />
      {!isMobile && <span>Sign out</span>}
    </Button>
  );
}
