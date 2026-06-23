"use client";

import { LogOut } from "lucide-react";
import { api } from "@/lib/api";
import { appToast } from "@/lib/toast";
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
      size={isMobile ? "icon-sm" : "sm"}
      className={cn(!isMobile && "w-full justify-start")}
      onClick={async () => {
        try {
          await api("/api/auth", { method: "DELETE" });
          appToast.success("Berhasil keluar");
        } catch (err) {
          appToast.error(err instanceof Error ? err.message : "Gagal keluar, coba lagi");
        } finally {
          window.location.href = "/admin/login";
        }
      }}
      title="Sign out"
    >
      <LogOut className={cn("h-4 w-4", !isMobile && "mr-2")} />
      {!isMobile && <span>Sign out</span>}
    </Button>
  );
}
