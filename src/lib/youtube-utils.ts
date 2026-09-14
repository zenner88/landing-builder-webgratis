export function getYouTubeEmbedUrl(urlInput?: string): string {
  if (!urlInput) return "";
  const clean = String(urlInput).trim();
  if (!clean) return "";

  // Direct 11-char video ID
  if (/^[a-zA-Z0-9_-]{11}$/.test(clean)) {
    return `https://www.youtube.com/embed/${clean}`;
  }

  const normalized =
    clean.startsWith("http://") || clean.startsWith("https://")
      ? clean
      : `https://${clean}`;

  try {
    const parsed = new URL(normalized);
    if (
      parsed.hostname.includes("youtube.com") ||
      parsed.hostname.includes("youtube-nocookie.com")
    ) {
      const v = parsed.searchParams.get("v");
      if (v) return `https://www.youtube.com/embed/${v}`;

      if (parsed.pathname.startsWith("/embed/")) {
        return normalized;
      }
      if (parsed.pathname.startsWith("/shorts/")) {
        const id = parsed.pathname.replace("/shorts/", "").split("/")[0];
        if (id) return `https://www.youtube.com/embed/${id}`;
      }
    } else if (parsed.hostname.includes("youtu.be")) {
      const id = parsed.pathname.replace(/^\//, "").split("/")[0];
      if (id) return `https://www.youtube.com/embed/${id}`;
    }
  } catch {
    // Fallback to regex matching
  }

  const match = clean.match(
    /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/))([\w-]{11})/
  );
  if (match && match[1]) {
    return `https://www.youtube.com/embed/${match[1]}`;
  }

  return clean.startsWith("http") ? clean : `https://${clean}`;
}
