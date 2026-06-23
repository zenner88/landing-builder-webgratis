import type { Metadata } from "next";
import { Suspense } from "react";
import { MediaClient } from "./media-client";
import { Loader2 } from "lucide-react";

export const metadata: Metadata = {
  title: "Media | Landing Builder",
};

export default function MediaPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-20 h-screen w-full">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      }
    >
      <MediaClient />
    </Suspense>
  );
}
