import { Prisma } from "@prisma/client";
import * as pagesRepository from "./pages.repository";

export async function createPage(title: string, slug: string, userId?: number) {
  try {
    const data: { title: string; slug: string; userId?: number } = { title, slug };
    if (userId !== undefined) data.userId = userId;
    const page = await pagesRepository.createPage(data);
    return { data: page, status: 201 as const };
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return { error: "Slug sudah dipakai, pilih slug lain", status: 409 as const };
    }
    return { error: "Gagal membuat page", status: 500 as const };
  }
}

export async function updatePage(id: string, data: Prisma.PageUpdateInput) {
  const page = await pagesRepository.updatePage(id, data);
  return { data: page, status: 200 as const };
}

export async function deletePage(id: string) {
  await pagesRepository.deletePage(id);
  return { status: 200 as const };
}
