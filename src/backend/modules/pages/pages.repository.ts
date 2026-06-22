import { Prisma } from "@prisma/client";
import { prisma } from "@/backend/utils/prisma";

export async function createPage(data: { title: string; slug: string }) {
  return prisma.page.create({
    data: { ...data, html: "" },
    select: { id: true, slug: true, title: true },
  });
}

export async function updatePage(id: string, data: Prisma.PageUpdateInput) {
  return prisma.page.update({
    where: { id },
    data,
    select: { id: true, slug: true, title: true, published: true, updatedAt: true },
  });
}

export async function deletePage(id: string) {
  return prisma.page.delete({ where: { id } });
}

export async function findPageBySlug(slug: string) {
  return prisma.page.findFirst({
    where: { slug, published: true },
    select: { id: true, slug: true, title: true, html: true, updatedAt: true },
  });
}

export async function findManyPages() {
  return prisma.page.findMany({
    select: { id: true, slug: true, title: true, published: true, updatedAt: true },
    orderBy: { updatedAt: "desc" },
  });
}

export async function findPageById(id: string) {
  return prisma.page.findUnique({ where: { id } });
}

export async function countPages() {
  return prisma.page.count();
}

export async function countPublishedPages() {
  return prisma.page.count({ where: { published: true } });
}

export async function countDraftPages() {
  return prisma.page.count({ where: { published: false } });
}

export async function findRecentPages(take: number) {
  return prisma.page.findMany({
    take,
    orderBy: { updatedAt: "desc" },
    select: { id: true, slug: true, title: true, published: true, updatedAt: true },
  });
}
