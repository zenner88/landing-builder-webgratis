import { PagesListClient } from "./pages-list-client";
import { CreatePageDialog } from "./create-page-dialog";
import { api } from "@/lib/api";
import { getCurrentSession } from "@/backend/utils/auth";

export const dynamic = "force-dynamic";

type PageData = {
  id: string;
  slug: string;
  title: string;
  published: boolean;
  updatedAt: Date;
};

export default async function PagesList() {
  const [pages, session] = await Promise.all([
    api<PageData[]>("/api/pages"),
    getCurrentSession(),
  ]);

  return (
    <div className="flex-1 space-y-6 p-6 md:p-10 max-w-6xl mx-auto w-full">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Pages
          </h1>
          <p className="text-sm text-muted-foreground">
            Kelola landing page Anda.
          </p>
        </div>
        <CreatePageDialog />
      </div>

      <PagesListClient initialPages={pages} isSuperadmin={session?.superadmin ?? false} />
    </div>
  );
}
