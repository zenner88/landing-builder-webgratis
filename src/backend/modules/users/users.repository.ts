import type { Prisma } from "@prisma/client";
import { prisma } from "@/backend/utils/prisma";

const USER_SELECT = {
  id: true,
  displayName: true,
  email: true,
  superadmin: true,
  groupId: true,
  group: { select: { id: true, name: true, key: true } },
  createdAt: true,
} satisfies Prisma.UserSelect;

export async function findManyUsers() {
  return prisma.user.findMany({
    select: USER_SELECT,
    orderBy: { id: "asc" },
  });
}

export async function findUserById(id: number) {
  return prisma.user.findUnique({
    where: { id },
    select: USER_SELECT,
  });
}

export async function findUserByEmail(email: string) {
  return prisma.user.findUnique({ where: { email } });
}

export async function createUser(data: {
  displayName: string;
  email: string;
  passwordHash: string;
  groupId: string | null;
}) {
  return prisma.user.create({
    data,
    select: USER_SELECT,
  });
}

export async function updateUser(
  id: number,
  data: {
    displayName?: string;
    email?: string;
    passwordHash?: string;
    groupId?: string | null;
  }
) {
  return prisma.user.update({
    where: { id },
    data,
    select: USER_SELECT,
  });
}

export async function deleteUser(id: number) {
  return prisma.user.delete({ where: { id } });
}

export async function countPagesByUser(userId: number) {
  return prisma.page.count({ where: { userId } });
}
