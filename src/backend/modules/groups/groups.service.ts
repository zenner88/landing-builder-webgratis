import * as groupsRepository from "./groups.repository";
import { isUniqueViolationError } from "@/backend/utils/db-errors";

const RESERVED_SUPERADMIN_GROUP_ID = 1;
const RESERVED_SUPERADMIN_GROUP_KEY = "superadmin";

export async function getGroups() {
  return groupsRepository.findManyGroups();
}

export async function getGroupById(id: number) {
  return groupsRepository.findGroupById(id);
}

export async function getPermissions() {
  return groupsRepository.findManyPermissions();
}

const KEY_PATTERN = /^[a-z][a-z0-9_-]{0,49}$/;

export async function createGroup(data: {
  key: string;
  name: string;
  description?: string | null;
  permissionIds: ReadonlyArray<number>;
}) {
  const key = data.key.trim().toLowerCase();
  const name = data.name.trim();

  if (!KEY_PATTERN.test(key)) {
    return { error: "Key harus huruf kecil, angka, strip, underscore (maks 50)", status: 400 as const };
  }
  if (!name) {
    return { error: "Nama wajib diisi", status: 400 as const };
  }
  if (key === RESERVED_SUPERADMIN_GROUP_KEY) {
    return { error: "Key superadmin di-reserve sistem", status: 403 as const };
  }
  if (name.length > 100) {
    return { error: "Nama terlalu panjang", status: 400 as const };
  }

  const existing = await groupsRepository.findGroupByKey(key);
  if (existing) {
    return { error: "Key sudah dipakai", status: 409 as const };
  }

  try {
    const group = await groupsRepository.createGroup({
      key,
      name,
      description: data.description?.trim() || null,
      permissionIds: data.permissionIds,
    });
    return { data: group, status: 201 as const };
  } catch (err) {
    if (isUniqueViolationError(err)) {
      return { error: "Key sudah dipakai", status: 409 as const };
    }
    return { error: "Gagal membuat group", status: 500 as const };
  }
}

export async function updateGroup(
  id: number,
  data: {
    name?: string;
    description?: string | null;
    permissionIds?: ReadonlyArray<number>;
  }
) {
  const existing = await groupsRepository.findGroupById(id);
  if (!existing) return { error: "Group tidak ditemukan", status: 404 as const };
  if (id === RESERVED_SUPERADMIN_GROUP_ID) {
    return { error: "Group superadmin tidak bisa diedit", status: 403 as const };
  }
  if (existing.isSystem && data.permissionIds !== undefined) {
    return { error: "Group sistem tidak bisa diedit permission-nya", status: 403 as const };
  }

  const updateData: {
    name?: string;
    description?: string | null;
    permissionIds?: ReadonlyArray<number>;
  } = {};

  if (data.name !== undefined) {
    const name = data.name.trim();
    if (!name) return { error: "Nama tidak boleh kosong", status: 400 as const };
    if (name.length > 100) return { error: "Nama terlalu panjang", status: 400 as const };
    updateData.name = name;
  }
  if (data.description !== undefined) {
    updateData.description = data.description?.trim() || null;
  }
  if (data.permissionIds !== undefined) {
    updateData.permissionIds = data.permissionIds;
  }

  const group = await groupsRepository.updateGroup(id, updateData);
  return { data: group, status: 200 as const };
}

export async function deleteGroup(id: number) {
  if (id === RESERVED_SUPERADMIN_GROUP_ID) {
    return { error: "Group superadmin tidak bisa dihapus", status: 403 as const };
  }

  return groupsRepository.deleteGroup(id);
}
