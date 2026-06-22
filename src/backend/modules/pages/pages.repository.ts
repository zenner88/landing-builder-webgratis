import { Prisma } from "@prisma/client";
import { prisma } from "@/backend/utils/prisma";

export async function createPage(data: {
  title: string;
  slug: string;
  html?: string;
  userId?: number;
  isTemplate?: boolean;
  description?: string;
  thumbnail?: string;
}) {
  return prisma.page.create({
    data: { ...data, html: data.html ?? "" },
    select: { id: true, slug: true, title: true },
  });
}

export async function updatePage(id: string, data: Prisma.PageUpdateInput) {
  return prisma.page.update({
    where: { id },
    data,
    select: { id: true, slug: true, title: true, published: true, isTemplate: true, description: true, thumbnail: true, updatedAt: true },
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

export async function findManyPages(userId?: number) {
  const where: Prisma.PageWhereInput = { isTemplate: false };
  if (userId !== undefined) where.userId = userId;

  return prisma.page.findMany({
    where,
    select: { id: true, slug: true, title: true, published: true, updatedAt: true },
    orderBy: { updatedAt: "desc" },
  });
}

export async function findTemplates() {
  return prisma.page.findMany({
    where: { isTemplate: true },
    select: {
      id: true,
      slug: true,
      title: true,
      description: true,
      thumbnail: true,
      updatedAt: true,
    },
    orderBy: { updatedAt: "desc" },
  });
}

export async function findPageById(id: string) {
  return prisma.page.findUnique({ where: { id } });
}

export async function countPages(userId?: number) {
  const where: Prisma.PageWhereInput = { isTemplate: false };
  if (userId !== undefined) where.userId = userId;
  return prisma.page.count({ where });
}

export async function countPublishedPages(userId?: number) {
  const where: Prisma.PageWhereInput = { published: true, isTemplate: false };
  if (userId !== undefined) where.userId = userId;
  return prisma.page.count({ where });
}

export async function countDraftPages(userId?: number) {
  const where: Prisma.PageWhereInput = { published: false, isTemplate: false };
  if (userId !== undefined) where.userId = userId;
  return prisma.page.count({ where });
}

export async function findRecentPages(take: number, userId?: number) {
  const where: Prisma.PageWhereInput = { isTemplate: false };
  if (userId !== undefined) where.userId = userId;

  return prisma.page.findMany({
    take,
    where,
    orderBy: { updatedAt: "desc" },
    select: { id: true, slug: true, title: true, published: true, updatedAt: true },
  });
}
