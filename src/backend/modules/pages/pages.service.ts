import { Prisma } from "@prisma/client";
import * as pagesRepository from "./pages.repository";

export async function createPage(
  title: string,
  slug: string,
  userId?: number,
  html?: string,
  isTemplate?: boolean,
  description?: string,
  thumbnail?: string
) {
  try {
    const data: {
      title: string;
      slug: string;
      userId?: number;
      html?: string;
      isTemplate?: boolean;
      description?: string;
      thumbnail?: string;
    } = { title, slug };
    if (userId !== undefined) data.userId = userId;
    if (html !== undefined) data.html = html;
    if (isTemplate !== undefined) data.isTemplate = isTemplate;
    if (description !== undefined) data.description = description;
    if (thumbnail !== undefined) data.thumbnail = thumbnail;
    const page = await pagesRepository.createPage(data);
    return { data: page, status: 201 as const };
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return { error: "Slug sudah dipakai, pilih slug lain", status: 409 as const };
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

export async function getPageById(id: string) {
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
  id: string,
  title?: string,
  html?: string,
  published?: boolean,
  isTemplate?: boolean,
  description?: string,
  thumbnail?: string
) {
  const data: Prisma.PageUpdateInput = {};
  if (html !== undefined) data.html = html;
  if (published !== undefined) data.published = published;
  if (title !== undefined) data.title = title;
  if (isTemplate !== undefined) data.isTemplate = isTemplate;
  if (description !== undefined) data.description = description;
  if (thumbnail !== undefined) data.thumbnail = thumbnail;
  const page = await pagesRepository.updatePage(id, data);
  return { data: page, status: 200 as const };
}

export async function deletePage(id: string) {
  await pagesRepository.deletePage(id);
  return { status: 200 as const };
}
