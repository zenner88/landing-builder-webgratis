import { prisma } from "@/backend/utils/prisma";

export async function findManyUsers() {
  return prisma.user.findMany({
    select: { id: true, displayName: true, email: true, superadmin: true, createdAt: true },
    orderBy: { id: "asc" },
  });
}

export async function findUserById(id: number) {
  return prisma.user.findUnique({
    where: { id },
    select: { id: true, displayName: true, email: true, superadmin: true, createdAt: true },
  });
}

export async function findUserByEmail(email: string) {
  return prisma.user.findUnique({ where: { email } });
}

export async function createUser(data: { displayName: string; email: string; passwordHash: string }) {
  return prisma.user.create({
    data,
    select: { id: true, displayName: true, email: true, superadmin: true, createdAt: true },
  });
}

export async function updateUser(id: number, data: { displayName?: string; email?: string; passwordHash?: string }) {
  return prisma.user.update({
    where: { id },
    data,
    select: { id: true, displayName: true, email: true, superadmin: true, createdAt: true },
  });
}

export async function deleteUser(id: number) {
  return prisma.user.delete({ where: { id } });
}

export async function countPagesByUser(userId: number) {
  return prisma.page.count({ where: { userId } });
}
