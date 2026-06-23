import type { Prisma } from "@prisma/client";
import { prisma } from "@/backend/utils/prisma";

const GROUP_SELECT = {
  id: true,
  key: true,
  name: true,
  description: true,
  isSystem: true,
  createdAt: true,
  updatedAt: true,
  _count: { select: { users: true, permissions: true } },
} satisfies Prisma.GroupSelect;

export async function findManyGroups() {
  return prisma.group.findMany({
    select: GROUP_SELECT,
    orderBy: { name: "asc" },
  });
}

export async function findGroupById(id: string) {
  return prisma.group.findUnique({
    where: { id },
    select: {
      ...GROUP_SELECT,
      permissions: {
        select: { permission: { select: { id: true, key: true, label: true } } },
      },
    },
  });
}

export async function findGroupByKey(key: string) {
  return prisma.group.findUnique({ where: { key } });
}

export async function createGroup(data: {
  key: string;
  name: string;
  description?: string | null;
  permissionIds: ReadonlyArray<string>;
}) {
  return prisma.$transaction(async (tx) => {
    const group = await tx.group.create({
      data: {
        key: data.key,
        name: data.name,
        description: data.description ?? null,
        permissions: {
          create: data.permissionIds.map((permissionId) => ({ permissionId })),
        },
      },
      select: GROUP_SELECT,
    });
    return group;
  });
}

export async function updateGroup(
  id: string,
  data: {
    name?: string;
    description?: string | null;
    permissionIds?: ReadonlyArray<string>;
  }
) {
  return prisma.$transaction(async (tx) => {
    const update: Prisma.GroupUpdateInput = {};
    if (data.name !== undefined) update.name = data.name;
    if (data.description !== undefined) update.description = data.description ?? null;

    const group = await tx.group.update({
      where: { id },
      data: update,
      select: GROUP_SELECT,
    });

    if (data.permissionIds !== undefined) {
      await tx.groupPermission.deleteMany({ where: { groupId: id } });
      if (data.permissionIds.length > 0) {
        await tx.groupPermission.createMany({
          data: data.permissionIds.map((permissionId) => ({ groupId: id, permissionId })),
        });
      }
    }

    return group;
  });
}

export async function deleteGroup(id: string) {
  const group = await prisma.group.findUnique({
    where: { id },
    select: { isSystem: true, _count: { select: { users: true } } },
  });
  if (!group) return { error: "Group tidak ditemukan", status: 404 as const };
  if (group.isSystem) return { error: "Group sistem tidak bisa dihapus", status: 403 as const };
  if (group._count.users > 0) {
    return {
      error: `Group masih dipakai oleh ${group._count.users} user`,
      status: 409 as const,
    };
  }
  await prisma.group.delete({ where: { id } });
  return { status: 200 as const };
}

export async function findManyPermissions() {
  return prisma.permission.findMany({
    select: { id: true, key: true, label: true },
    orderBy: { key: "asc" },
  });
}
