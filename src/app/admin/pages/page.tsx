import { apiGet } from "@/lib/api";
import { PagesListClient } from "./pages-list-client";
import { CreatePageDialog } from "./create-page-dialog";

export const dynamic = "force-dynamic";

type PageData = {
  id: string;
  slug: string;
  title: string;
  published: boolean;
  updatedAt: string;
};

export default async function PagesList() {
  const pages = await apiGet<PageData[]>("/api/pages");

  return (
    <div className="space-y-6 p-6 md:p-10 max-w-7xl mx-auto w-full">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">Landing Pages</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Kelola, edit visual GrapesJS, dan lihat preview landing page promosi Anda.
          </p>
        </div>
        <CreatePageDialog triggerClassName="bg-violet-600 hover:bg-violet-700 text-white shadow-md shadow-violet-600/10" />
      </div>

      <PagesListClient initialPages={pages} />
    </div>
  );
}
