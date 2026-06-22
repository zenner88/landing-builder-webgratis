import Link from "next/link";
import { ChevronLeft } from "lucide-react";

import { NewPageForm } from "./new-page-form";

export default function NewPage() {
  return (
    <div className="mx-auto max-w-lg space-y-6 p-6 md:p-8">
      <div>
        <Link
          href="/admin/pages"
          className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="mr-1 h-4 w-4" /> Back to pages
        </Link>
      </div>
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">New landing page</h1>
        <p className="text-sm text-muted-foreground">
          Slug akan jadi URL: <code className="rounded bg-muted px-1">/p/[slug]</code>
        </p>
      </div>
      <NewPageForm />
    </div>
  );
}
