import * as pagesRepository from "./pages.repository";
import {
  MODULES,
  type ActorWithAccess,
  assertModuleActionPermission,
} from "@/backend/utils/permissions";
import { isUniqueViolationError } from "@/backend/utils/db-errors";
import * as domainsRepository from "@/backend/modules/domains/domains.repository";
import { canManageDomains } from "@/backend/modules/domains/domains.service";
import { normalizeDomainHost } from "@/backend/utils/domain-host";

export type CreatePageInput = {
  title: string;
  slug: string;
  userId?: number;
  domainId?: number | null;
  html?: string;
  metaPixelId?: string | null;
  isTemplate?: boolean;
  description?: string;
  thumbnail?: string;
};

export type UpdatePageInput = {
  title?: string;
  html?: string;
  metaPixelId?: string | null;
  published?: boolean;
  isTemplate?: boolean;
  description?: string;
  thumbnail?: string;
  domainId?: number | null;
  slug?: string;
};

async function getVisibleDomainIds(userId?: number) {
  if (userId === undefined) return undefined;
  return domainsRepository.findAssignedDomainIdsByUserId(userId);
}

async function canActorUseDomain(
  actor: ActorWithAccess | null,
  domainId: number | null | undefined
) {
  if (domainId === undefined || domainId === null) return true;
  if (!actor) return false;
  if (canManageDomains(actor)) return true;

  const domainIds = await domainsRepository.findAssignedDomainIdsByUserId(actor.userId);
  return domainIds.includes(domainId);
}

async function canActorAccessPage(actor: ActorWithAccess | null, pageId: number | null, pageDomainId: number | null) {
  if (!actor) return false;
  if (canManageDomains(actor)) return true;
  if (pageId === null) return false;
  if (pageDomainId === null) return true;

  const domainIds = await domainsRepository.findAssignedDomainIdsByUserId(actor.userId);
  return domainIds.includes(pageDomainId);
}

function normalizeMetaPixelId(value: string | null | undefined) {
  if (value === undefined) return { value: undefined } as const;

  const normalized = value?.trim() ?? "";
  if (!normalized) return { value: null } as const;
  if (!/^\d+$/.test(normalized)) {
    return {
      error: "Meta Pixel ID tidak valid. Isi angka Pixel ID saja.",
      status: 400 as const,
    };
  }

  return { value: normalized } as const;
}

export async function createPage(input: CreatePageInput, actor: ActorWithAccess | null) {
  try {
    const moduleId = input.isTemplate ? MODULES.TEMPLATES : MODULES.PAGES;
    assertModuleActionPermission(actor, moduleId, "create");

    const data: {
      title: string;
      slug: string;
      userId?: number;
      domainId?: number | null;
      html?: string;
      metaPixelId?: string | null;
      isTemplate?: boolean;
      description?: string;
      thumbnail?: string;
    } = { title: input.title, slug: input.slug };
    const metaPixelResult = normalizeMetaPixelId(input.metaPixelId);
    if ("error" in metaPixelResult) {
      return { error: metaPixelResult.error, status: metaPixelResult.status };
    }

    if (input.userId !== undefined) data.userId = input.userId;
    if (input.domainId !== undefined) data.domainId = input.domainId;
    if (input.html !== undefined) data.html = input.html;
    if (metaPixelResult.value !== undefined) data.metaPixelId = metaPixelResult.value;
    if (input.isTemplate !== undefined) data.isTemplate = input.isTemplate;
    if (input.description !== undefined) data.description = input.description;
    if (input.thumbnail !== undefined) data.thumbnail = input.thumbnail;

    if (!(await canActorUseDomain(actor, input.domainId))) {
      return { error: "Domain page tidak tersedia untuk user ini", status: 403 as const };
    }

    const page = await pagesRepository.createPage(data);
    return { data: page, status: 201 as const };
  } catch (err) {
    if (isUniqueViolationError(err)) {
      return { error: "Slug sudah dipakai, pilih slug lain", status: 409 as const };
    }
    if (err instanceof Error && err.message.startsWith("PERMISSION_DENIED")) {
      return { error: err.message, status: 403 as const };
    }
    return { error: "Gagal membuat page", status: 500 as const };
  }
}

export async function getPages(userId?: number) {
  const visibleDomainIds = await getVisibleDomainIds(userId);
  const pages = await pagesRepository.findManyPages(visibleDomainIds);
  return pages.map((p) => {
    const { html, css } = parsePageContent(p.html);
    const { html: _, ...rest } = p;
    return {
      ...rest,
      previewHtml: html,
      previewCss: css,
    };
  });
}

export function parsePageContent(htmlField: string): { html: string; css: string } {
  try {
    const parsed = JSON.parse(htmlField);
    if (typeof parsed === "object" && parsed !== null) {
      return {
        html: typeof parsed.html === "string" ? parsed.html : "",
        css: typeof parsed.css === "string" ? parsed.css : "",
      };
    }
  } catch {}
  return { html: htmlField, css: "" };
}

export async function getTemplates() {
  const templates = await pagesRepository.findTemplates();
  return templates.map((t) => {
    const { html, css } = parsePageContent(t.html);
    return {
      id: t.id,
      slug: t.slug,
      title: t.title,
      description: t.description,
      thumbnail: t.thumbnail,
      updatedAt: t.updatedAt,
      previewHtml: html,
      previewCss: css,
    };
  });
}

export async function getPageById(id: number, actor?: ActorWithAccess | null) {
  const page = await pagesRepository.findPageById(id);
  if (!page) return undefined;
  if (actor === undefined) return page;
  return (await canActorAccessPage(actor, page.id, page.domainId)) ? page : undefined;
}

export async function getPublicPage(slug: string, requestHost?: string | null) {
  const page = await pagesRepository.findPageBySlug(slug);
  if (!page) return null;
  if (page.domainId !== null) {
    const normalizedRequestHost = normalizeDomainHost(requestHost ?? "");
    const normalizedPageHost = normalizeDomainHost(page.domain_host ?? "");
    if (!normalizedRequestHost || normalizedRequestHost !== normalizedPageHost) {
      return null;
    }
  }

  const { html, css } = parsePageContent(page.html);

  return { html, css, title: page.title, metaPixelId: page.metaPixelId };
}

export async function getPageStats(userId?: number) {
  const visibleDomainIds = await getVisibleDomainIds(userId);
  const [total, published, draft, recentPages] = await Promise.all([
    pagesRepository.countPages(visibleDomainIds),
    pagesRepository.countPublishedPages(visibleDomainIds),
    pagesRepository.countDraftPages(visibleDomainIds),
    pagesRepository.findRecentPages(3, visibleDomainIds),
  ]);
  return { total, published, draft, recentPages };
}

export async function updatePage(
  id: number,
  input: UpdatePageInput,
  actor: ActorWithAccess | null
) {
  try {
    const existing = await pagesRepository.findPageById(id);
    if (!existing) {
      return { error: "Page tidak ditemukan", status: 404 as const };
    }
    if (!(await canActorAccessPage(actor, existing.id, existing.domainId))) {
      return { error: "Page tidak ditemukan", status: 404 as const };
    }

    const moduleId =
      existing.isTemplate || input.isTemplate === true
        ? MODULES.TEMPLATES
        : MODULES.PAGES;
    assertModuleActionPermission(actor, moduleId, "update");

    const data: {
      html?: string;
      metaPixelId?: string | null;
      published?: boolean;
      title?: string;
      isTemplate?: boolean;
      description?: string | null;
      thumbnail?: string | null;
      domainId?: number | null;
      slug?: string;
    } = {};
    if (input.html !== undefined) data.html = input.html;
    const metaPixelResult = normalizeMetaPixelId(input.metaPixelId);
    if ("error" in metaPixelResult) {
      return { error: metaPixelResult.error, status: metaPixelResult.status };
    }
    if (metaPixelResult.value !== undefined) data.metaPixelId = metaPixelResult.value;
    if (input.published !== undefined) data.published = input.published;
    if (input.title !== undefined) data.title = input.title;
    if (input.isTemplate !== undefined) data.isTemplate = input.isTemplate;
    if (input.description !== undefined) data.description = input.description;
    if (input.thumbnail !== undefined) data.thumbnail = input.thumbnail;
    if (input.domainId !== undefined) data.domainId = input.domainId;
    if (input.slug !== undefined) data.slug = input.slug;

    if (!(await canActorUseDomain(actor, input.domainId))) {
      return { error: "Domain page tidak tersedia untuk user ini", status: 403 as const };
    }

    const page = await pagesRepository.updatePage(id, data);
    return { data: page, status: 200 as const };
  } catch (err) {
    if (isUniqueViolationError(err)) {
      return { error: "Slug sudah dipakai, pilih slug lain", status: 409 as const };
    }
    if (err instanceof Error && err.message.startsWith("PERMISSION_DENIED")) {
      return { error: err.message, status: 403 as const };
    }
    return { error: "Gagal update page", status: 500 as const };
  }
}

export async function deletePage(id: number, actor: ActorWithAccess | null) {
  try {
    const existing = await pagesRepository.findPageById(id);
    if (!existing) {
      return { error: "Page tidak ditemukan", status: 404 as const };
    }
    if (!(await canActorAccessPage(actor, existing.id, existing.domainId))) {
      return { error: "Page tidak ditemukan", status: 404 as const };
    }

    const moduleId = existing.isTemplate ? MODULES.TEMPLATES : MODULES.PAGES;
    assertModuleActionPermission(actor, moduleId, "delete");

    await pagesRepository.deletePage(id);
    return { status: 200 as const };
  } catch (err) {
    if (err instanceof Error && err.message.startsWith("PERMISSION_DENIED")) {
      return { error: err.message, status: 403 as const };
    }
    return { error: "Gagal menghapus page", status: 500 as const };
  }
}
