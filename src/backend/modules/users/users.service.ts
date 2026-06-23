import { hashPassword } from "@/backend/utils/auth";
import * as usersRepository from "./users.repository";
import * as groupsRepository from "@/backend/modules/groups/groups.repository";
import * as domainsRepository from "@/backend/modules/domains/domains.repository";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RESERVED_SUPERADMIN_USER_ID = 1;

export async function getUsers() {
  return usersRepository.findManyUsers();
}

export async function createUser(data: {
  displayName: string;
  email: string;
  password: string;
  groupId?: number | null;
  domainIds?: ReadonlyArray<number>;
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

  const domainIds = Array.from(new Set((data.domainIds ?? []).filter((id) => Number.isInteger(id) && id > 0)));
  if (domainIds.length > 0) {
    const domains = await domainsRepository.findDomainsByIds(domainIds);
    if (domains.length !== domainIds.length) {
      return { error: "Ada domain yang tidak ditemukan", status: 400 as const };
    }
  }

  const passwordHash = hashPassword(data.password);
  const user = await usersRepository.createUser({
    displayName,
    email,
    passwordHash,
    groupId: data.groupId ?? null,
    domainIds,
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
    domainIds?: ReadonlyArray<number>;
  }
) {
  if (id === RESERVED_SUPERADMIN_USER_ID) {
    return { error: "User superadmin tidak bisa diedit", status: 403 as const };
  }

  const update: {
    displayName?: string;
    email?: string;
    passwordHash?: string;
    groupId?: number | null;
    domainIds?: ReadonlyArray<number>;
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

  if (data.domainIds !== undefined) {
    const domainIds = Array.from(new Set(data.domainIds.filter((value) => Number.isInteger(value) && value > 0)));
    if (domainIds.length > 0) {
      const domains = await domainsRepository.findDomainsByIds(domainIds);
      if (domains.length !== domainIds.length) {
        return { error: "Ada domain yang tidak ditemukan", status: 400 as const };
      }
    }
    update.domainIds = domainIds;
  }

  const user = await usersRepository.updateUser(id, update);
  return { data: user, status: 200 as const };
}

export async function deleteUser(id: number) {
  if (id === RESERVED_SUPERADMIN_USER_ID) {
    return { error: "User superadmin tidak bisa dihapus", status: 403 as const };
  }

  const pageCount = await usersRepository.countPagesByUser(id);
  if (pageCount > 0) {
    return { error: `User memiliki ${pageCount} halaman, hapus atau pindahkan dulu`, status: 409 as const };
  }

  const domainCount = await usersRepository.countDomainsByUser(id);
  if (domainCount > 0) {
    return { error: `User masih memiliki ${domainCount} assignment domain`, status: 409 as const };
  }

  await usersRepository.deleteUser(id);
  return { status: 200 as const };
}
