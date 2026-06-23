"use client";

import { useState, type FormEvent } from "react";
import { Plus, Pencil, Trash2, Loader2, AlertCircle, Shield } from "lucide-react";
import { api } from "@/lib/api";
import { appToast } from "@/lib/toast";
import { confirmModal } from "@/lib/confirm-modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { PERMISSION_LIST } from "@/backend/utils/permissions";

type GroupItem = {
  id: string;
  key: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  createdAt: string | Date;
  updatedAt: string | Date;
  _count: { users: number; permissions: number };
};

type Permission = { id: string; key: string; label: string };

type DialogMode = "create" | "edit" | null;

type PermissionEntry = (typeof PERMISSION_LIST)[number];

const PERMISSIONS_BY_MODULE: Record<string, PermissionEntry[]> = PERMISSION_LIST.reduce(
  (acc, p) => {
    (acc[p.moduleId] ??= []).push(p);
    return acc;
  },
  {} as Record<string, PermissionEntry[]>
);

export function GroupsClient({
  initialGroups,
  permissions,
}: {
  initialGroups: GroupItem[];
  permissions: Permission[];
}) {
  const [groups, setGroups] = useState<GroupItem[]>(initialGroups);
  const [dialogMode, setDialogMode] = useState<DialogMode>(null);
  const [editGroup, setEditGroup] = useState<GroupItem | null>(null);
  const [form, setForm] = useState({
    key: "",
    name: "",
    description: "",
    permissionIds: [] as string[],
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [formPending, setFormPending] = useState(false);

  const permissionIdByKey = new Map(permissions.map((p) => [p.key, p.id]));

  function openCreate() {
    setEditGroup(null);
    setForm({ key: "", name: "", description: "", permissionIds: [] });
    setFormError(null);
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
      setDialogMode("edit");
    } catch (err) {
      appToast.error(err instanceof Error ? err.message : "Gagal memuat group");
    }
  }

  function closeDialog() {
    setDialogMode(null);
    setEditGroup(null);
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

    try {
      if (dialogMode === "create") {
        await api("/api/groups", {
          method: "POST",
          body: {
            key: form.key,
            name: form.name,
            description: form.description,
            permissionIds: form.permissionIds,
          },
        });
        appToast.success("Group berhasil dibuat");
      } else if (dialogMode === "edit" && editGroup) {
        const body: {
          name?: string;
          description?: string | null;
          permissionIds?: string[];
        } = { name: form.name, description: form.description };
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

      <div className="border border-border bg-card rounded-lg overflow-hidden">
        {groups.length === 0 ? (
          <div className="text-center py-12 text-sm text-muted-foreground">
            Belum ada group.
          </div>
        ) : (
          <div className="divide-y divide-border">
            {groups.map((group) => (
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
                    <Badge variant="outline" className="text-[10px] font-mono px-2 py-0.5 rounded-full h-auto text-muted-foreground">
                      {group.key}
                    </Badge>
                  </div>
                  {group.description ? (
                    <p className="text-xs text-muted-foreground">{group.description}</p>
                  ) : null}
                  <p className="text-xs text-muted-foreground">
                    {group._count.users} user • {group._count.permissions} permission
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <Button variant="ghost" size="icon-sm" onClick={() => openEdit(group)} title="Edit group">
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  {!group.isSystem ? (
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
        <DialogContent className="sm:max-w-2xl p-6 max-h-[90vh] overflow-y-auto">
          <DialogHeader className="space-y-1.5">
            <DialogTitle className="text-base font-semibold text-foreground">
              {dialogMode === "create" ? "Buat Group" : `Edit Group: ${editGroup?.name}`}
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              {dialogMode === "create"
                ? "Tambahkan group baru dengan permission sesuai peran."
                : editGroup?.isSystem
                  ? "Group sistem. Nama dan deskripsi bisa diedit, permission mengikuti standar sistem."
                  : "Ubah nama, deskripsi, dan permission group."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 pt-2">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-medium text-foreground" htmlFor="group-key">
                  Key
                </label>
                <Input
                  id="group-key"
                  className="bg-background border border-input text-sm h-9 rounded-md font-mono"
                  value={form.key}
                  onChange={(e) => setForm({ ...form, key: e.target.value })}
                  required
                  disabled={dialogMode === "edit" || formPending}
                  placeholder="e.g. editor"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-medium text-foreground" htmlFor="group-name">
                  Nama
                </label>
                <Input
                  id="group-name"
                  className="bg-background border border-input text-sm h-9 rounded-md"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                  disabled={formPending}
                  placeholder="e.g. Editor"
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-medium text-foreground" htmlFor="group-desc">
                Deskripsi
              </label>
              <Textarea
                id="group-desc"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                rows={2}
                disabled={formPending}
                placeholder="Jelaskan kegunaan group ini..."
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-foreground">Permissions</label>
                {editGroup?.isSystem ? (
                  <span className="text-[10px] text-muted-foreground">
                    Group sistem - permission tidak bisa diubah
                  </span>
                ) : (
                  <span className="text-[10px] text-muted-foreground">
                    {form.permissionIds.length} dipilih
                  </span>
                )}
              </div>
              <div className="border border-border rounded-lg divide-y divide-border">
                {Object.entries(PERMISSIONS_BY_MODULE).map(([moduleId, perms]) => (
                  <div key={moduleId} className="p-3 space-y-2">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      {moduleId}
                    </p>
                    <div className="space-y-1.5">
                      {perms.map((p) => {
                        const id = permissionIdByKey.get(p.key);
                        if (!id) return null;
                        const checked = form.permissionIds.includes(id);
                        return (
                          <label
                            key={p.key}
                            className="flex items-center gap-2 text-xs cursor-pointer hover:bg-muted/30 px-2 py-1.5 rounded-md transition-colors"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => togglePermission(p.key)}
                              disabled={editGroup?.isSystem || formPending}
                              className="rounded border-input"
                            />
                            <span className="text-foreground flex-1">{p.label}</span>
                            <code className="text-[10px] text-muted-foreground font-mono">{p.key}</code>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {formError ? (
              <div className="flex items-center gap-2 rounded-md bg-destructive/10 p-3 text-xs text-destructive">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <p className="font-medium">{formError}</p>
              </div>
            ) : null}

            <DialogFooter className="gap-2 sm:gap-0 pt-4 border-t border-border">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={closeDialog}
                disabled={formPending}
              >
                Batal
              </Button>
              <Button type="submit" disabled={formPending}>
                {formPending ? (
                  <>
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    Menyimpan...
                  </>
                ) : (
                  "Simpan"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
