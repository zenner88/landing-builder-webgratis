import { isUniqueViolationError } from "@/backend/utils/db-errors";
import { assertModuleActionPermission, MODULES, PERMISSIONS, canUsePermission, type ActorWithAccess } from "@/backend/utils/permissions";
import { isValidDomainHost, normalizeDomainHost } from "@/backend/utils/domain-host";
import * as domainsRepository from "./domains.repository";

export function canManageDomains(actor: ActorWithAccess | null | undefined): boolean {
  return (
    canUsePermission(actor, PERMISSIONS.DOMAINS_CREATE) ||
    canUsePermission(actor, PERMISSIONS.DOMAINS_UPDATE) ||
    canUsePermission(actor, PERMISSIONS.DOMAINS_DELETE)
  );
}

function normalizeAndValidateHost(input: string) {
  const host = normalizeDomainHost(input);
  if (!isValidDomainHost(host)) return null;
  return host;
}

export async function getDomains(actor: ActorWithAccess | null) {
  assertModuleActionPermission(actor, MODULES.DOMAINS, "view");
  return domainsRepository.findManyDomains();
}

export async function createDomain(hostInput: string, actor: ActorWithAccess | null) {
  assertModuleActionPermission(actor, MODULES.DOMAINS, "create");

  const host = normalizeAndValidateHost(hostInput);
  if (!host) {
    return { error: "Host domain tidak valid", status: 400 as const };
  }

  const existing = await domainsRepository.findDomainByHost(host);
  if (existing) {
    return { error: "Domain sudah terdaftar", status: 409 as const };
  }

  try {
    const domain = await domainsRepository.createDomain(host);
    return { data: domain, status: 201 as const };
  } catch (err) {
    if (isUniqueViolationError(err)) {
      return { error: "Domain sudah terdaftar", status: 409 as const };
    }
    return { error: "Gagal membuat domain", status: 500 as const };
  }
}

export async function updateDomain(id: number, hostInput: string, actor: ActorWithAccess | null) {
  assertModuleActionPermission(actor, MODULES.DOMAINS, "update");

  const existing = await domainsRepository.findDomainById(id);
  if (!existing) {
    return { error: "Domain tidak ditemukan", status: 404 as const };
  }

  const host = normalizeAndValidateHost(hostInput);
  if (!host) {
    return { error: "Host domain tidak valid", status: 400 as const };
  }

  const duplicate = await domainsRepository.findDomainByHost(host);
  if (duplicate && duplicate.id !== id) {
    return { error: "Domain sudah terdaftar", status: 409 as const };
  }

  try {
    const domain = await domainsRepository.updateDomain(id, host);
    return { data: domain, status: 200 as const };
  } catch (err) {
    if (isUniqueViolationError(err)) {
      return { error: "Domain sudah terdaftar", status: 409 as const };
    }
    return { error: "Gagal mengubah domain", status: 500 as const };
  }
}

export async function deleteDomain(id: number, actor: ActorWithAccess | null) {
  assertModuleActionPermission(actor, MODULES.DOMAINS, "delete");

  const existing = await domainsRepository.findDomainById(id);
  if (!existing) {
    return { error: "Domain tidak ditemukan", status: 404 as const };
  }

  const [userCount, pageCount] = await Promise.all([
    domainsRepository.countUsersByDomainId(id),
    domainsRepository.countPagesByDomainId(id),
  ]);

  if (userCount > 0 || pageCount > 0) {
    return {
      error: `Domain masih dipakai oleh ${userCount} user dan ${pageCount} page`,
      status: 409 as const,
    };
  }

  await domainsRepository.deleteDomain(id);
  return { status: 200 as const };
}
