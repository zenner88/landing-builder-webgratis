import * as pagesRepository from "./pages.repository";
import { MODULES, type ActorWithAccess, assertModuleActionPermission } from "@/backend/utils/permissions";
import { isUniqueViolationError } from "@/backend/utils/db-errors";

export type CreatePageInput = {
  title: string;
  slug: string;
  userId?: number;
  html?: string;
  isTemplate?: boolean;
  description?: string;
  thumbnail?: string;
};

export type UpdatePageInput = {
  title?: string;
  html?: string;
  published?: boolean;
  isTemplate?: boolean;
  description?: string;
  thumbnail?: string;
};

export async function createPage(input: CreatePageInput, actor: ActorWithAccess | null) {
  try {
    const moduleId = input.isTemplate ? MODULES.TEMPLATES : MODULES.PAGES;
    assertModuleActionPermission(actor, moduleId, "create");

    const data: {
      title: string;
      slug: string;
      userId?: number;
      html?: string;
      isTemplate?: boolean;
      description?: string;
      thumbnail?: string;
    } = { title: input.title, slug: input.slug };
    if (input.userId !== undefined) data.userId = input.userId;
    if (input.html !== undefined) data.html = input.html;
    if (input.isTemplate !== undefined) data.isTemplate = input.isTemplate;
    if (input.description !== undefined) data.description = input.description;
    if (input.thumbnail !== undefined) data.thumbnail = input.thumbnail;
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
  return pagesRepository.findManyPages(userId);
}

export async function getTemplates() {
  return pagesRepository.findTemplates();
}

export async function getPageById(id: number) {
  return pagesRepository.findPageById(id);
}

export async function getPublicPage(slug: string) {
  const page = await pagesRepository.findPageBySlug(slug);
  if (!page) return null;

  let html = page.html;
  let css = "";

  try {
    const parsed = JSON.parse(page.html);
    if (typeof parsed === "object" && parsed !== null) {
      html = typeof parsed.html === "string" ? parsed.html : "";
      css = typeof parsed.css === "string" ? parsed.css : "";
    }
  } catch {}

  return { html, css, title: page.title };
}

export async function getPageStats(userId?: number) {
  const [total, published, draft, recentPages] = await Promise.all([
    pagesRepository.countPages(userId),
    pagesRepository.countPublishedPages(userId),
    pagesRepository.countDraftPages(userId),
    pagesRepository.findRecentPages(3, userId),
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

    const moduleId =
      existing.isTemplate || input.isTemplate === true
        ? MODULES.TEMPLATES
        : MODULES.PAGES;
    assertModuleActionPermission(actor, moduleId, "update");

    const data: {
      html?: string;
      published?: boolean;
      title?: string;
      isTemplate?: boolean;
      description?: string | null;
      thumbnail?: string | null;
    } = {};
    if (input.html !== undefined) data.html = input.html;
    if (input.published !== undefined) data.published = input.published;
    if (input.title !== undefined) data.title = input.title;
    if (input.isTemplate !== undefined) data.isTemplate = input.isTemplate;
    if (input.description !== undefined) data.description = input.description;
    if (input.thumbnail !== undefined) data.thumbnail = input.thumbnail;
    const page = await pagesRepository.updatePage(id, data);
    return { data: page, status: 200 as const };
  } catch (err) {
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
