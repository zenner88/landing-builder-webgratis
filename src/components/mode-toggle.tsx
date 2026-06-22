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
      <div className="grid grid-cols-3 gap-1 p-1 bg-zinc-100 dark:bg-zinc-900 rounded-lg">
        <div className="h-8 rounded-md bg-zinc-200/50 dark:bg-zinc-800/50 animate-pulse" />
        <div className="h-8 rounded-md bg-zinc-200/50 dark:bg-zinc-800/50 animate-pulse" />
        <div className="h-8 rounded-md bg-zinc-200/50 dark:bg-zinc-800/50 animate-pulse" />
      </div>
    );
  }

  const options = [
    { value: "light", label: "Terang", icon: Sun },
    { value: "dark", label: "Gelap", icon: Moon },
    { value: "system", label: "Sistem", icon: Laptop },
  ];

  return (
    <div className="grid grid-cols-3 gap-1 p-1 bg-zinc-100/80 dark:bg-zinc-900/80 border border-zinc-200/30 dark:border-zinc-800/40 rounded-lg">
      {options.map((opt) => {
        const Icon = opt.icon;
        const isActive = theme === opt.value;
        return (
          <button
            key={opt.value}
            onClick={() => setTheme(opt.value)}
            className={cn(
              "flex flex-col items-center justify-center gap-1 py-1.5 rounded-md transition-all text-[10px] font-medium cursor-pointer relative",
              isActive
                ? "bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 shadow-sm border border-zinc-200/40 dark:border-zinc-800/50"
                : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 hover:bg-zinc-200/40 dark:hover:bg-zinc-800/40"
            )}
            title={`${opt.label} Mode`}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" />
            <span className="text-[9px]">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

