import "grapesjs/dist/css/grapes.min.css";
import "@/components/builder/grapes-builder.css";

export default function AdminNoSidebarLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="h-screen w-screen overflow-hidden">
      {children}
    </div>
  );
}
