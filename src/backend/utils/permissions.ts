export const MODULES = {
  PAGES: "pages",
  TEMPLATES: "templates",
  MEDIA: "media",
  USERS: "users",
  GROUPS: "groups",
  DOMAINS: "domains",
} as const;

export type ModuleId = (typeof MODULES)[keyof typeof MODULES];
export const MODULE_ACTIONS = ["view", "create", "update", "delete"] as const;
export type ModuleAction = (typeof MODULE_ACTIONS)[number];
export type ModuleActionPermission = `${ModuleId}.${ModuleAction}`;

export const PERMISSIONS = {
  PAGES_VIEW: "pages.view",
  PAGES_CREATE: "pages.create",
  PAGES_UPDATE: "pages.update",
  PAGES_DELETE: "pages.delete",
  TEMPLATES_VIEW: "templates.view",
  TEMPLATES_CREATE: "templates.create",
  TEMPLATES_UPDATE: "templates.update",
  TEMPLATES_DELETE: "templates.delete",
  MEDIA_VIEW: "media.view",
  MEDIA_CREATE: "media.create",
  MEDIA_UPDATE: "media.update",
  MEDIA_DELETE: "media.delete",
  USERS_VIEW: "users.view",
  USERS_CREATE: "users.create",
  USERS_UPDATE: "users.update",
  USERS_DELETE: "users.delete",
  GROUPS_VIEW: "groups.view",
  GROUPS_CREATE: "groups.create",
  GROUPS_UPDATE: "groups.update",
  GROUPS_DELETE: "groups.delete",
  DOMAINS_VIEW: "domains.view",
  DOMAINS_CREATE: "domains.create",
  DOMAINS_UPDATE: "domains.update",
  DOMAINS_DELETE: "domains.delete",
} as const;

export const PERMISSION_LIST: ReadonlyArray<{ key: string; label: string; moduleId: ModuleId; action: ModuleAction }> = [
  { key: PERMISSIONS.PAGES_VIEW, label: "Lihat halaman", moduleId: MODULES.PAGES, action: "view" },
  { key: PERMISSIONS.PAGES_CREATE, label: "Buat halaman", moduleId: MODULES.PAGES, action: "create" },
  { key: PERMISSIONS.PAGES_UPDATE, label: "Edit halaman", moduleId: MODULES.PAGES, action: "update" },
  { key: PERMISSIONS.PAGES_DELETE, label: "Hapus halaman", moduleId: MODULES.PAGES, action: "delete" },
  { key: PERMISSIONS.TEMPLATES_VIEW, label: "Lihat template", moduleId: MODULES.TEMPLATES, action: "view" },
  { key: PERMISSIONS.TEMPLATES_CREATE, label: "Buat template", moduleId: MODULES.TEMPLATES, action: "create" },
  { key: PERMISSIONS.TEMPLATES_UPDATE, label: "Edit template", moduleId: MODULES.TEMPLATES, action: "update" },
  { key: PERMISSIONS.TEMPLATES_DELETE, label: "Hapus template", moduleId: MODULES.TEMPLATES, action: "delete" },
  { key: PERMISSIONS.MEDIA_VIEW, label: "Lihat media", moduleId: MODULES.MEDIA, action: "view" },
  { key: PERMISSIONS.MEDIA_CREATE, label: "Upload media", moduleId: MODULES.MEDIA, action: "create" },
  { key: PERMISSIONS.MEDIA_UPDATE, label: "Edit media", moduleId: MODULES.MEDIA, action: "update" },
  { key: PERMISSIONS.MEDIA_DELETE, label: "Hapus media", moduleId: MODULES.MEDIA, action: "delete" },
  { key: PERMISSIONS.USERS_VIEW, label: "Lihat user", moduleId: MODULES.USERS, action: "view" },
  { key: PERMISSIONS.USERS_CREATE, label: "Buat user", moduleId: MODULES.USERS, action: "create" },
  { key: PERMISSIONS.USERS_UPDATE, label: "Edit user", moduleId: MODULES.USERS, action: "update" },
  { key: PERMISSIONS.USERS_DELETE, label: "Hapus user", moduleId: MODULES.USERS, action: "delete" },
  { key: PERMISSIONS.GROUPS_VIEW, label: "Lihat group", moduleId: MODULES.GROUPS, action: "view" },
  { key: PERMISSIONS.GROUPS_CREATE, label: "Buat group", moduleId: MODULES.GROUPS, action: "create" },
  { key: PERMISSIONS.GROUPS_UPDATE, label: "Edit group", moduleId: MODULES.GROUPS, action: "update" },
  { key: PERMISSIONS.GROUPS_DELETE, label: "Hapus group", moduleId: MODULES.GROUPS, action: "delete" },
  { key: PERMISSIONS.DOMAINS_VIEW, label: "Lihat domain", moduleId: MODULES.DOMAINS, action: "view" },
  { key: PERMISSIONS.DOMAINS_CREATE, label: "Buat domain", moduleId: MODULES.DOMAINS, action: "create" },
  { key: PERMISSIONS.DOMAINS_UPDATE, label: "Edit domain", moduleId: MODULES.DOMAINS, action: "update" },
  { key: PERMISSIONS.DOMAINS_DELETE, label: "Hapus domain", moduleId: MODULES.DOMAINS, action: "delete" },
];

export const MODULE_VISIBILITY: ReadonlyArray<{ moduleId: ModuleId; label: string; requiredPermissions: ReadonlyArray<string> }> = [
  { moduleId: MODULES.PAGES, label: "Pages", requiredPermissions: [PERMISSIONS.PAGES_VIEW] },
  { moduleId: MODULES.TEMPLATES, label: "Templates", requiredPermissions: [PERMISSIONS.TEMPLATES_VIEW] },
  { moduleId: MODULES.MEDIA, label: "Media", requiredPermissions: [PERMISSIONS.MEDIA_VIEW] },
  { moduleId: MODULES.USERS, label: "Users", requiredPermissions: [PERMISSIONS.USERS_VIEW] },
  { moduleId: MODULES.GROUPS, label: "Groups", requiredPermissions: [PERMISSIONS.GROUPS_VIEW] },
  { moduleId: MODULES.DOMAINS, label: "Domains", requiredPermissions: [PERMISSIONS.DOMAINS_VIEW] },
];

export function getModuleActionPermission(
  moduleId: ModuleId,
  action: ModuleAction
): ModuleActionPermission {
  return `${moduleId}.${action}`;
}

export type ActorWithAccess = {
  userId: number;
  superadmin: boolean;
  permissions: ReadonlyArray<string>;
};

export function toActor(
  session: { userId: number; superadmin: boolean } | null,
  permissions: ReadonlyArray<string> = []
): ActorWithAccess | null {
  if (!session) return null;
  return { userId: session.userId, superadmin: session.superadmin, permissions };
}

export function canUsePermission(
  actor: ActorWithAccess | null | undefined,
  permission: string
): boolean {
  if (!actor) return false;
  if (actor.superadmin) return true;
  return actor.permissions.includes(permission);
}

export function canUseModuleAction(
  actor: ActorWithAccess | null | undefined,
  moduleId: ModuleId,
  action: ModuleAction
): boolean {
  return canUsePermission(actor, getModuleActionPermission(moduleId, action));
}

export function assertModuleActionPermission(
  actor: ActorWithAccess | null | undefined,
  moduleId: ModuleId,
  action: ModuleAction
): void {
  if (!canUseModuleAction(actor, moduleId, action)) {
    throw new Error(`PERMISSION_DENIED: ${getModuleActionPermission(moduleId, action)}`);
  }
}

export function isModuleVisible(
  actor: ActorWithAccess | null | undefined,
  moduleId: ModuleId
): boolean {
  if (!actor) return false;
  if (actor.superadmin) return true;
  const moduleConfig = MODULE_VISIBILITY.find((m) => m.moduleId === moduleId);
  if (!moduleConfig) return false;
  return moduleConfig.requiredPermissions.some((p) => actor.permissions.includes(p));
}
