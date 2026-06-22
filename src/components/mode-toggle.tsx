"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { Moon, Sun, Laptop } from "lucide-react";
import { cn } from "@/lib/utils";

export function ModeToggle() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="grid grid-cols-3 gap-1 p-1 bg-muted/60 border border-border/50 rounded-xl">
        <div className="h-8 rounded-lg bg-muted/50 animate-pulse" />
        <div className="h-8 rounded-lg bg-muted/50 animate-pulse" />
        <div className="h-8 rounded-lg bg-muted/50 animate-pulse" />
      </div>
    );
  }

  const options = [
    { value: "light", label: "Terang", icon: Sun },
    { value: "dark", label: "Gelap", icon: Moon },
    { value: "system", label: "Sistem", icon: Laptop },
  ];

  return (
    <div className="grid grid-cols-3 gap-1 p-1 bg-muted/60 border border-border/50 rounded-xl">
      {options.map((opt) => {
        const Icon = opt.icon;
        const isActive = theme === opt.value;
        return (
          <button
            key={opt.value}
            onClick={() => setTheme(opt.value)}
            className={cn(
              "flex items-center justify-center py-2 px-3 rounded-lg transition-all border cursor-pointer",
              isActive
                ? "bg-background text-foreground shadow-xs border-border"
                : "text-muted-foreground hover:text-foreground hover:bg-muted border-transparent"
            )}
            title={`${opt.label} Mode`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="sr-only">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

