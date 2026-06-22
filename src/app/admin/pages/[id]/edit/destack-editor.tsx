"use client";

import dynamic from "next/dynamic";
import React, { useEffect, useRef, useState } from "react";

// Destack's ContentProvider reads from window.location.pathname and the
// destack HTTP API in development. It must not be SSR'd.
const ContentProvider = dynamic(
  () => import("destack").then((m) => m.ContentProvider),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full items-center justify-center bg-white text-sm text-muted-foreground">
        Loading editor...
      </div>
    ),
  }
);

type Props = {
  pageId: string;
  slug: string;
  onChange?: (html: string) => void;
};

export function DestackEditor({ pageId, slug, onChange }: Props) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // The destack editor uses location.pathname to decide which file to load.
  // We override pathname to /<slug> so it loads data/<slug>.html
  // (we will seed that file from initialHtml on first mount).
  useEffect(() => {
    if (typeof window === "undefined") return;
    const target = `/${slug}`;
    if (window.location.pathname !== target) {
      window.history.replaceState(null, "", target);
    }
  }, [slug]);

  // Seed the filesystem html file by calling the destack save endpoint
  // exactly once. Destack's editor expects the file to exist; if not, it
  // shows a default empty page. We prefill it from the DB on first mount.
  const seededRef = useRef(false);
  useEffect(() => {
    if (seededRef.current) return;
    if (typeof window === "undefined") return;
    seededRef.current = true;

    void fetch(`/api/builder/page-data/${pageId}`, { method: "GET" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { html?: string } | null) => {
        const html = data?.html ?? "";
        return fetch(
          `/api/builder/handle?path=/${encodeURIComponent(slug)}&ext=html`,
          {
            method: "POST",
            headers: { "Content-Type": "text/html" },
            body: html,
          }
        );
      })
      .then(() => {
        // Notify parent that we've seeded (so it can run a save cycle)
        onChange?.("__seeded__");
        // Reload to make destack pick up the seed
        window.location.reload();
      })
      .catch(() => {
        /* ignore */
      });
  }, [pageId, slug, onChange]);

  if (!mounted) {
    return (
      <div className="flex h-full items-center justify-center bg-white text-sm text-muted-foreground">
        Preparing editor...
      </div>
    );
  }

  // No `data` prop: destack renders the <Editor> (GrapesJS UI)
  const TypedProvider = ContentProvider as unknown as React.ComponentType<{
    data?: Array<{ name: string; content: string }>;
    standaloneServer?: boolean;
  }>;
  return <TypedProvider standaloneServer={false} />;
}
