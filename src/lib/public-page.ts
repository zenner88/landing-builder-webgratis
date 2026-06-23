export function buildPublicPagePath(slug: string) {
  return `/${slug}`;
}

export function buildPublicPageHref(slug: string, domainHost?: string | null) {
  const path = buildPublicPagePath(slug);
  if (!domainHost) return path;
  return `//${domainHost}${path}`;
}

export function buildPublicPageLabel(slug: string, domainHost?: string | null) {
  const path = buildPublicPagePath(slug);
  if (!domainHost) return path;
  return `${domainHost}${path}`;
}
