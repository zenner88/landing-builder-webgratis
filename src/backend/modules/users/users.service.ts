import { hashPassword } from "@/backend/utils/auth";
import * as usersRepository from "./users.repository";
import * as groupsRepository from "@/backend/modules/groups/groups.repository";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function getUsers() {
  return usersRepository.findManyUsers();
}

export async function createUser(data: {
  displayName: string;
  email: string;
  password: string;
  groupId?: number | null;
}) {
  const displayName = data.displayName.trim();
  const email = data.email.trim().toLowerCase();

  if (!displayName) {
    return { error: "Display name wajib diisi", status: 400 as const };
  }
  if (!EMAIL_PATTERN.test(email)) {
    return { error: "Email tidak valid", status: 400 as const };
  }
  if (!data.password || data.password.length < 6) {
    return { error: "Password minimal 6 karakter", status: 400 as const };
  }

  const existing = await usersRepository.findUserByEmail(email);
  if (existing) {
    return { error: "Email sudah terdaftar", status: 409 as const };
  }

  if (data.groupId !== undefined && data.groupId !== null) {
    const group = await groupsRepository.findGroupById(data.groupId);
    if (!group) {
      return { error: "Group tidak ditemukan", status: 400 as const };
    }
  }

  const passwordHash = hashPassword(data.password);
  const user = await usersRepository.createUser({
    displayName,
    email,
    passwordHash,
    groupId: data.groupId ?? null,
  });
  return { data: user, status: 201 as const };
}

export async function updateUser(
  id: number,
  data: {
    displayName?: string;
    email?: string;
    password?: string;
    groupId?: number | null;
  }
) {
  const update: {
    displayName?: string;
    email?: string;
    passwordHash?: string;
    groupId?: number | null;
  } = {};

  if (data.displayName !== undefined) {
    const displayName = data.displayName.trim();
    if (!displayName) {
      return { error: "Display name tidak boleh kosong", status: 400 as const };
    }
    update.displayName = displayName;
  }

  if (data.email !== undefined) {
    const email = data.email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(email)) {
      return { error: "Email tidak valid", status: 400 as const };
    }
    const existing = await usersRepository.findUserByEmail(email);
    if (existing && existing.id !== id) {
      return { error: "Email sudah terdaftar", status: 409 as const };
    }
    update.email = email;
  }

  if (data.password) {
    if (data.password.length < 6) {
      return { error: "Password minimal 6 karakter", status: 400 as const };
    }
    update.passwordHash = hashPassword(data.password);
  }

  if (data.groupId !== undefined) {
    if (data.groupId === null || data.groupId === 0) {
      update.groupId = null;
    } else {
      const group = await groupsRepository.findGroupById(data.groupId);
      if (!group) {
        return { error: "Group tidak ditemukan", status: 400 as const };
      }
      update.groupId = data.groupId;
    }
  }

  const user = await usersRepository.updateUser(id, update);
  return { data: user, status: 200 as const };
}

export async function deleteUser(id: number) {
  if (id === 1) {
    return { error: "Superadmin tidak bisa dihapus", status: 403 as const };
  }

  const pageCount = await usersRepository.countPagesByUser(id);
  if (pageCount > 0) {
    return { error: `User memiliki ${pageCount} halaman, hapus atau pindahkan dulu`, status: 409 as const };
  }

  await usersRepository.deleteUser(id);
  return { status: 200 as const };
}
