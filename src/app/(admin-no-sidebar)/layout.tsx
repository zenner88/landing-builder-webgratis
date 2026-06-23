import { ThemeProvider } from "@/components/theme-provider";
import "grapesjs/dist/css/grapes.min.css";
import "./grapes-overrides.css";

export default function AdminNoSidebarLayout({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" forcedTheme="light">
      <div className="light text-foreground bg-background h-screen">
        {children}
      </div>
    </ThemeProvider>
  );
}
