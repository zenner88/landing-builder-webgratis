"use client";

import { useState, type FormEvent } from "react";
import { Plus, Pencil, Trash2, Loader2, AlertCircle, Shield, Eye, Settings, X, Check, Search } from "lucide-react";
import { api } from "@/lib/api";
import { appToast } from "@/lib/toast";
import { confirmModal } from "@/lib/confirm-modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { PERMISSION_LIST, MODULES, type ModuleId } from "@/backend/utils/permissions";

type GroupItem = {
  id: number;
  key: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  createdAt: string | Date;
  updatedAt: string | Date;
  _count: { users: number; permissions: number };
};

type Permission = { id: number; key: string; label: string };

type DialogMode = "create" | "edit" | null;

type PermissionEntry = (typeof PERMISSION_LIST)[number];

type ModuleGroupOrder = "content" | "people";

const MODULE_GROUP_ORDER: ReadonlyArray<{ id: ModuleGroupOrder; label: string }> = [
  { id: "content", label: "Content" },
  { id: "people", label: "People" },
];

const MODULE_GROUP_MAP: Record<ModuleId, ModuleGroupOrder> = {
  [MODULES.PAGES]: "content",
  [MODULES.TEMPLATES]: "content",
  [MODULES.MEDIA]: "content",
  [MODULES.USERS]: "people",
  [MODULES.GROUPS]: "people",
  [MODULES.DOMAINS]: "people",
};

const MODULE_LABEL: Record<ModuleId, string> = {
  [MODULES.PAGES]: "Pages",
  [MODULES.TEMPLATES]: "Templates",
  [MODULES.MEDIA]: "Media",
  [MODULES.USERS]: "Users",
  [MODULES.GROUPS]: "Groups",
  [MODULES.DOMAINS]: "Domains",
};

const MODULE_ORDER: ReadonlyArray<ModuleId> = [
  MODULES.PAGES,
  MODULES.TEMPLATES,
  MODULES.MEDIA,
  MODULES.USERS,
  MODULES.GROUPS,
  MODULES.DOMAINS,
];
const RESERVED_SUPERADMIN_GROUP_ID = 1;

const PERMISSIONS_BY_MODULE: Record<ModuleId, PermissionEntry[]> = PERMISSION_LIST.reduce(
  (acc, p) => {
    (acc[p.moduleId] ??= []).push(p);
    return acc;
  },
  {} as Record<ModuleId, PermissionEntry[]>
);

function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s_-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
}

export function GroupsClient({
  initialGroups,
  permissions,
}: {
  initialGroups: GroupItem[];
  permissions: Permission[];
}) {
  const [groups, setGroups] = useState<GroupItem[]>(initialGroups);
  const [search, setSearch] = useState("");
  const [dialogMode, setDialogMode] = useState<DialogMode>(null);
  const [editGroup, setEditGroup] = useState<GroupItem | null>(null);
  const [form, setForm] = useState({
    key: "",
    name: "",
    description: "",
    permissionIds: [] as number[],
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [formPending, setFormPending] = useState(false);
  const [openedModuleId, setOpenedModuleId] = useState<ModuleId | null>(null);

  const permissionIdByKey = new Map(permissions.map((p) => [p.key, p.id]));

  function openCreate() {
    setEditGroup(null);
    setForm({ key: "", name: "", description: "", permissionIds: [] });
    setFormError(null);
    setOpenedModuleId(null);
    setDialogMode("create");
  }

  async function openEdit(group: GroupItem) {
    try {
      const detail = await api<GroupItem & { permissions: { permission: Permission }[] }>(
        `/api/groups/${group.id}`
      );
      setEditGroup(detail);
      setForm({
        key: detail.key,
        name: detail.name,
        description: detail.description ?? "",
        permissionIds: detail.permissions.map((gp) => gp.permission.id),
      });
      setFormError(null);
      setOpenedModuleId(null);
      setDialogMode("edit");
    } catch (err) {
      appToast.error(err instanceof Error ? err.message : "Gagal memuat group");
    }
  }

  function closeDialog() {
    setDialogMode(null);
    setEditGroup(null);
    setOpenedModuleId(null);
  }

  function updateName(name: string) {
    setForm((prev) => ({
      ...prev,
      name,
      key: prev.key && prev.key !== slugify(prev.name) ? prev.key : slugify(name),
    }));
  }

  function togglePermission(permissionKey: string) {
    const id = permissionIdByKey.get(permissionKey);
    if (!id) return;
    setForm((prev) =>
      prev.permissionIds.includes(id)
        ? { ...prev, permissionIds: prev.permissionIds.filter((x) => x !== id) }
        : { ...prev, permissionIds: [...prev.permissionIds, id] }
    );
  }

  function toggleModulePermissions(moduleId: ModuleId) {
    if (editGroup?.isSystem) return;
    const modulePerms = PERMISSIONS_BY_MODULE[moduleId] ?? [];
    const ids = modulePerms
      .map((p) => permissionIdByKey.get(p.key))
      .filter((id): id is number => Boolean(id));
    setForm((prev) => {
      const allOn = ids.every((id) => prev.permissionIds.includes(id));
      return {
        ...prev,
        permissionIds: allOn
          ? prev.permissionIds.filter((id) => !ids.includes(id))
          : Array.from(new Set([...prev.permissionIds, ...ids])),
      };
    });
  }

  function isModuleChecked(moduleId: ModuleId) {
    const modulePerms = PERMISSIONS_BY_MODULE[moduleId] ?? [];
    const ids = modulePerms
      .map((p) => permissionIdByKey.get(p.key))
      .filter((id): id is number => Boolean(id));
    if (ids.length === 0) return false;
    return ids.every((id) => form.permissionIds.includes(id));
  }

  async function loadGroups() {
    try {
      const data = await api<GroupItem[]>("/api/groups");
      setGroups(data);
    } catch (err) {
      appToast.error(err instanceof Error ? err.message : "Gagal memuat groups");
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    setFormPending(true);

    const finalKey = form.key.trim() || slugify(form.name);
    if (dialogMode === "create" && !finalKey) {
      setFormError("Nama wajib diisi untuk generate key");
      setFormPending(false);
      return;
    }

    try {
      if (dialogMode === "create") {
        await api("/api/groups", {
          method: "POST",
          body: {
            key: finalKey,
            name: form.name.trim(),
            description: form.description.trim() || undefined,
            permissionIds: form.permissionIds,
          },
        });
        appToast.success("Group berhasil dibuat");
      } else if (dialogMode === "edit" && editGroup) {
        const body: {
          name?: string;
          description?: string | null;
          permissionIds?: number[];
        } = {
          name: form.name.trim(),
          description: form.description.trim() || null,
        };
        if (!editGroup.isSystem) {
          body.permissionIds = form.permissionIds;
        }
        await api(`/api/groups/${editGroup.id}`, { method: "PATCH", body });
        appToast.success("Group berhasil diperbarui");
      }
      closeDialog();
      await loadGroups();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gagal menyimpan group";
      setFormError(msg);
      appToast.error(msg);
    } finally {
      setFormPending(false);
    }
  }

  async function handleDelete(group: GroupItem) {
    if (group.isSystem) {
      appToast.error("Group sistem tidak bisa dihapus");
      return;
    }
    const confirmed = await confirmModal(
      `Hapus group "${group.name}"? Tindakan ini tidak dapat dibatalkan.`,
      { title: "Hapus Group", confirmText: "Hapus", cancelText: "Batal", destructive: true }
    );
    if (!confirmed) return;

    try {
      await api(`/api/groups/${group.id}`, { method: "DELETE" });
      appToast.success(`Group "${group.name}" dihapus`);
      await loadGroups();
    } catch (err) {
      appToast.error(err instanceof Error ? err.message : "Gagal menghapus group");
    }
  }

  const moduleGroupsWithItems = MODULE_GROUP_ORDER.map((group) => ({
    id: group.id,
    label: group.label,
    items: MODULE_ORDER.filter((m) => MODULE_GROUP_MAP[m] === group.id),
  }));

  const filteredGroups = groups.filter(
    (g) =>
      g.name.toLowerCase().includes(search.toLowerCase()) ||
      g.key.toLowerCase().includes(search.toLowerCase()) ||
      (g.description ?? "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex-1 space-y-6 p-6 md:p-10 max-w-6xl mx-auto w-full">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Group Access
          </h1>
          <p className="text-sm text-muted-foreground">
            Atur role & permission yang menentukan akses user di konsol admin.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="mr-1.5 h-4 w-4" />
          Buat Group
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-center justify-between bg-card p-4 rounded-lg border border-border">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Cari berdasarkan nama, key, atau deskripsi..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 bg-background border border-input focus-visible:ring-ring/20 focus-visible:border-ring transition-all text-sm h-10 rounded-md"
          />
        </div>
        <div className="text-xs text-muted-foreground font-medium self-center px-1">
          {filteredGroups.length} dari {groups.length} group
        </div>
      </div>

      <div className="border border-border bg-card rounded-lg overflow-hidden">
        {filteredGroups.length === 0 ? (
          <div className="text-center py-12 text-sm text-muted-foreground">
            {search ? `Tidak ada group yang cocok dengan "${search}"` : "Belum ada group."}
          </div>
        ) : (
          <div className="divide-y divide-border">
            {filteredGroups.map((group) => (
              <div
                key={group.id}
                className="flex items-center justify-between px-5 py-3.5 hover:bg-muted/30 transition-colors"
              >
                <div className="space-y-1 min-w-0 pr-4">
                  <div className="flex items-center gap-2.5">
                    <Shield className="h-4 w-4 text-muted-foreground shrink-0" />
                    <p className="text-sm font-medium text-foreground">{group.name}</p>
                    {group.isSystem ? (
                      <Badge variant="secondary" className="text-[10px] font-medium px-2 py-0.5 rounded-full h-auto">
                        System
                      </Badge>
                    ) : null}
                  </div>
                  {group.description ? (
                    <p className="text-xs text-muted-foreground">{group.description}</p>
                  ) : null}
                  <p className="text-xs text-muted-foreground">
                    {group._count.users} user • {group._count.permissions} permission
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => openEdit(group)}
                    title={group.id === RESERVED_SUPERADMIN_GROUP_ID ? "Group superadmin tidak bisa diedit" : "Edit group"}
                    disabled={group.id === RESERVED_SUPERADMIN_GROUP_ID}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  {!group.isSystem && group.id !== RESERVED_SUPERADMIN_GROUP_ID ? (
                    <Button
                      variant="destructive"
                      size="icon-sm"
                      onClick={() => handleDelete(group)}
                      title="Hapus group"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Dialog open={dialogMode !== null} onOpenChange={(open) => !open && closeDialog()}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto p-6">
          <DialogHeader className="space-y-1.5">
            <DialogTitle className="text-base font-semibold text-foreground">
              {dialogMode === "create" ? "Tambah Group Access" : `Edit Group Access: ${editGroup?.name}`}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="group-name">Nama Group</Label>
                <Input
                  id="group-name"
                  className="bg-background border border-input text-sm h-9 rounded-md"
                  value={form.name}
                  onChange={(e) => updateName(e.target.value)}
                  required
                  disabled={formPending}
                  placeholder="Contoh: Manager, Staff, Admin"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="group-desc">Deskripsi</Label>
                <Textarea
                  id="group-desc"
                  className="bg-background border border-input text-sm rounded-md"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  rows={2}
                  disabled={formPending}
                  placeholder="Deskripsi singkat tentang group ini..."
                />
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Eye className="h-4 w-4 text-muted-foreground" />
                <Label className="text-sm font-semibold">Module yang Bisa Diakses</Label>
              </div>

              {editGroup?.isSystem ? (
                <p className="text-xs text-muted-foreground bg-muted/40 rounded-md px-3 py-2">
                  Group sistem. Permission mengikuti standar sistem dan tidak dapat diedit.
                </p>
              ) : null}

              <div className="space-y-4">
                {moduleGroupsWithItems.map((group) => (
                  <div key={group.id} className="space-y-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      {group.label}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 items-start gap-3">
                      {group.items.map((moduleId) => {
                        const modulePerms = PERMISSIONS_BY_MODULE[moduleId] ?? [];
                        const hasPermissions = modulePerms.length > 0;
                        const checked = isModuleChecked(moduleId);
                        const opened = openedModuleId === moduleId;
                        return (
                          <div
                            key={moduleId}
                            onClick={() => hasPermissions && toggleModulePermissions(moduleId)}
                            className="rounded-md border bg-card p-2.5 cursor-pointer transition-all select-none hover:bg-muted/30"
                          >
                            <div className="flex items-center gap-2">
                              <Checkbox
                                id={`mod-${moduleId}`}
                                checked={checked}
                                onCheckedChange={() => toggleModulePermissions(moduleId)}
                                onClick={(e) => e.stopPropagation()}
                                disabled={editGroup?.isSystem || formPending}
                              />
                              <Label
                                htmlFor={`mod-${moduleId}`}
                                className="text-sm cursor-pointer flex-1 font-medium"
                              >
                                {MODULE_LABEL[moduleId]}
                              </Label>
                              {hasPermissions ? (
                                <Button
                                  type="button"
                                  size="icon"
                                  variant={opened ? "secondary" : "ghost"}
                                  className="h-7 w-7"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setOpenedModuleId((prev) => (prev === moduleId ? null : moduleId));
                                  }}
                                  title={`Atur permission ${MODULE_LABEL[moduleId]}`}
                                  disabled={editGroup?.isSystem || formPending}
                                >
                                  <Settings className="h-3.5 w-3.5" />
                                </Button>
                              ) : (
                                <div className="h-7 w-7" aria-hidden="true" />
                              )}
                            </div>
                            {hasPermissions && opened ? (
                              <div
                                className="mt-2 space-y-1.5 border-t pt-2"
                                onClick={(e) => e.stopPropagation()}
                              >
                                {modulePerms.map((p) => {
                                  const id = permissionIdByKey.get(p.key);
                                  if (!id) return null;
                                  const isChecked = form.permissionIds.includes(id);
                                  return (
                                    <div
                                      key={p.key}
                                      onClick={() => togglePermission(p.key)}
                                      className="flex items-center gap-2 p-1.5 -mx-1 rounded hover:bg-muted/50 cursor-pointer"
                                    >
                                      <Checkbox
                                        id={`perm-${p.key}`}
                                        checked={isChecked}
                                        onCheckedChange={() => togglePermission(p.key)}
                                        onClick={(e) => e.stopPropagation()}
                                        disabled={editGroup?.isSystem || formPending}
                                      />
                                      <Label
                                        htmlFor={`perm-${p.key}`}
                                        className="text-xs cursor-pointer flex-1"
                                      >
                                        {p.label}
                                      </Label>
                                    </div>
                                  );
                                })}
                              </div>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              {!editGroup?.isSystem ? (
                <p className="text-[10px] text-muted-foreground">
                  {form.permissionIds.length} permission dipilih
                </p>
              ) : null}
            </div>

            {formError ? (
              <div className="flex items-center gap-2 rounded-md bg-destructive/10 p-3 text-xs text-destructive">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <p className="font-medium">{formError}</p>
              </div>
            ) : null}

            <DialogFooter className="gap-2 sm:gap-0 pt-2 border-t border-border">
              <Button
                type="button"
                variant="outline"
                onClick={closeDialog}
                disabled={formPending}
              >
                <X className="mr-1.5 h-4 w-4" />
                Batal
              </Button>
              <Button type="submit" disabled={formPending}>
                {formPending ? (
                  <>
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    Menyimpan...
                  </>
                ) : (
                  <>
                    <Check className="mr-1.5 h-4 w-4" />
                    Simpan
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
