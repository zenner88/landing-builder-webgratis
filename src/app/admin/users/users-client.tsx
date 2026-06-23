"use client";

import { useState, type FormEvent } from "react";
import { Plus, Pencil, Trash2, Loader2, AlertCircle, Calendar, Shield, Search, Globe } from "lucide-react";
import { api } from "@/lib/api";
import { appToast } from "@/lib/toast";
import { SearchableSelectMulti } from "./searchable-select-multi";
import { confirmModal } from "@/lib/confirm-modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type UserData = {
  id: number;
  displayName: string;
  email: string;
  superadmin: boolean;
  groupId: number | null;
  group: { id: number; name: string; key: string } | null;
  createdAt: string | Date;
  domains?: Array<{ id: number; host: string }>;
};

type DomainOption = {
  id: number;
  host: string;
};

type Group = {
  id: number;
  key: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  createdAt: string | Date;
  updatedAt: string | Date;
  _count: { users: number; permissions: number };
};

type DialogMode = "create" | "edit" | null;

function formatDate(d: Date | string) {
  return new Date(d).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

const NO_GROUP = "__none__";
const RESERVED_SUPERADMIN_USER_ID = 1;

export function UsersClient({
  initialUsers,
  groups,
  domains,
}: {
  initialUsers: UserData[];
  groups: Group[];
  domains: DomainOption[];
}) {
  const [users, setUsers] = useState<UserData[]>(initialUsers);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [dialogMode, setDialogMode] = useState<DialogMode>(null);
  const [editUser, setEditUser] = useState<UserData | null>(null);
  const [form, setForm] = useState<{
    displayName: string;
    email: string;
    password: string;
    groupId: string;
    domainIds: number[];
  }>({
    displayName: "",
    email: "",
    password: "",
    groupId: NO_GROUP,
    domainIds: [],
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [formPending, setFormPending] = useState(false);

  function openCreate() {
    setEditUser(null);
    setForm({ displayName: "", email: "", password: "", groupId: NO_GROUP, domainIds: [] });
    setFormError(null);
    setDialogMode("create");
  }

  function openEdit(user: UserData) {
    setEditUser(user);
    setForm({
      displayName: user.displayName,
      email: user.email,
      password: "",
      groupId: String(user.groupId ?? "") || NO_GROUP,
      domainIds: (user.domains ?? []).map((d) => d.id),
    });
    setFormError(null);
    setDialogMode("edit");
  }

  function closeDialog() {
    setDialogMode(null);
    setEditUser(null);
  }

  async function loadUsers() {
    try {
      const data = await api<UserData[]>("/api/users");
      setUsers(data);
      setError(null);
    } catch {
      setError("Gagal memuat data users");
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    setFormPending(true);

    const groupIdPayload = form.groupId === NO_GROUP ? null : Number(form.groupId);

    try {
      if (dialogMode === "create") {
        const body: {
          displayName: string;
          email: string;
          password?: string;
          groupId: number | null;
          domainIds: number[];
        } = {
          displayName: form.displayName,
          email: form.email,
          groupId: groupIdPayload,
          domainIds: form.domainIds,
        };
        if (form.password) body.password = form.password;
        await api("/api/users", { method: "POST", body });
        appToast.success("User berhasil dibuat");
      } else if (dialogMode === "edit" && editUser) {
        const body: {
          displayName?: string;
          email?: string;
          password?: string;
          groupId?: number | null;
          domainIds?: number[];
        } = {};
        if (form.displayName !== editUser.displayName) body.displayName = form.displayName;
        if (form.email !== editUser.email) body.email = form.email;
        if (form.password) body.password = form.password;
        const currentGroupId = editUser.groupId ?? null;
        if (groupIdPayload !== currentGroupId) body.groupId = groupIdPayload;
        
        const currentDomainIds = [...(editUser.domains ?? []).map((d) => d.id)].sort((a, b) => a - b);
        const nextDomainIds = [...form.domainIds].sort((a, b) => a - b);
        const domainsChanged = JSON.stringify(currentDomainIds) !== JSON.stringify(nextDomainIds);
        if (domainsChanged) {
          body.domainIds = form.domainIds;
        }

        if (Object.keys(body).length === 0) {
          closeDialog();
          return;
        }
        await api(`/api/users/${editUser.id}`, { method: "PATCH", body });
        appToast.success("User berhasil diperbarui");
      }
      closeDialog();
      await loadUsers();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gagal menyimpan user";
      setFormError(msg);
      appToast.error(msg);
    } finally {
      setFormPending(false);
    }
  }

  async function handleDelete(user: UserData) {
    const confirmed = await confirmModal(
      `Hapus user "${user.displayName}"? Tindakan ini tidak dapat dibatalkan.`,
      {
        title: "Hapus User",
        confirmText: "Hapus",
        cancelText: "Batal",
        destructive: true,
      }
    );
    if (!confirmed) return;

    try {
      await api(`/api/users/${user.id}`, { method: "DELETE" });
      appToast.success(`User "${user.displayName}" dihapus`);
      await loadUsers();
    } catch (err) {
      appToast.error(err instanceof Error ? err.message : "Gagal menghapus user");
    }
  }

  const filteredUsers = users.filter(
    (u) =>
      u.displayName.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex-1 space-y-6 p-6 md:p-10 max-w-6xl mx-auto w-full">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Users
          </h1>
          <p className="text-sm text-muted-foreground">
            Kelola pengguna yang dapat mengakses konsol administrator.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="mr-1.5 h-4 w-4" />
          Add User
        </Button>
      </div>

      {error ? (
        <div className="flex items-center gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      ) : null}

      <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-center justify-between bg-card p-4 rounded-lg border border-border">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Cari berdasarkan nama atau email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 bg-background border border-input focus-visible:ring-ring/20 focus-visible:border-ring transition-all text-sm h-10 rounded-md"
          />
        </div>
        <div className="text-xs text-muted-foreground font-medium self-center px-1">
          {filteredUsers.length} dari {users.length} user
        </div>
      </div>

      <div className="border border-border bg-card rounded-lg overflow-hidden">
        {filteredUsers.length === 0 ? (
          <div className="text-center py-12 text-sm text-muted-foreground">
            {search ? `Tidak ada user yang cocok dengan "${search}"` : "Belum ada pengguna."}
          </div>
        ) : (
          <div className="divide-y divide-border">
            {filteredUsers.map((user) => (
              <div key={user.id} className="flex items-center justify-between px-5 py-3.5 hover:bg-muted/30 transition-colors">
                <div className="space-y-1 min-w-0 pr-4">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <p className="text-sm font-medium text-foreground">{user.displayName}</p>
                    {user.group ? (
                      <Badge variant="secondary" className="text-[10px] font-medium px-2 py-0.5 rounded-full h-auto">
                        <Shield className="mr-1 h-2.5 w-2.5" />
                        {user.group.name}
                      </Badge>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground flex-wrap">
                    <span>{user.email}</span>
                    <span className="text-muted-foreground/30">|</span>
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3 w-3 text-muted-foreground" /> {formatDate(user.createdAt)}
                    </span>
                    {user.domains && user.domains.length > 0 && (
                      <>
                        <span className="text-muted-foreground/30">|</span>
                        <div className="flex items-center gap-1 flex-wrap">
                          <span className="font-semibold text-muted-foreground">Domains:</span>
                          {user.domains.map((d) => (
                            <Badge key={d.id} variant="outline" className="text-[9px] font-normal px-1.5 py-0 border-border/80 h-auto flex items-center gap-0.5">
                              <Globe className="h-2 w-2 text-muted-foreground" />
                              {d.host}
                            </Badge>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => openEdit(user)}
                    title={user.id === RESERVED_SUPERADMIN_USER_ID ? "User superadmin tidak bisa diedit" : "Edit user"}
                    disabled={user.id === RESERVED_SUPERADMIN_USER_ID}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="destructive"
                    size="icon-sm"
                    onClick={() => handleDelete(user)}
                    title={user.id === RESERVED_SUPERADMIN_USER_ID ? "User superadmin tidak bisa dihapus" : "Hapus user"}
                    disabled={user.id === RESERVED_SUPERADMIN_USER_ID}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Dialog open={dialogMode !== null} onOpenChange={(open) => !open && closeDialog()}>
        <DialogContent className="sm:max-w-md p-6">
          <DialogHeader className="space-y-1.5">
            <DialogTitle className="text-base font-semibold text-foreground">
              {dialogMode === "create" ? "Tambah User" : "Edit User"}
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              {dialogMode === "create"
                ? "Tambahkan kredensial untuk pengguna baru."
                : "Ubah data kredensial untuk pengguna ini."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 pt-2">
            <div className="space-y-2">
              <label className="text-xs font-medium text-foreground" htmlFor="displayName">
                Display Name
              </label>
              <Input
                id="displayName"
                className="bg-background border border-input focus-visible:ring-ring/20 focus-visible:border-ring transition-all text-sm h-9 rounded-md"
                value={form.displayName}
                onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                required
                disabled={formPending}
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-medium text-foreground" htmlFor="email">
                Email
              </label>
              <Input
                id="email"
                type="email"
                className="bg-background border border-input focus-visible:ring-ring/20 focus-visible:border-ring transition-all text-sm h-9 rounded-md"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
                disabled={formPending}
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-medium text-foreground" htmlFor="password">
                {dialogMode === "create" ? "Password" : "Password (kosongkan jika tidak diubah)"}
              </label>
              <Input
                id="password"
                type="password"
                className="bg-background border border-input focus-visible:ring-ring/20 focus-visible:border-ring transition-all text-sm h-9 rounded-md"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required={dialogMode === "create"}
                disabled={formPending}
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-medium text-foreground" htmlFor="groupId">
                Group Access
              </label>
              <Select
                value={form.groupId}
                onValueChange={(value) => setForm({ ...form, groupId: value })}
                disabled={formPending}
              >
                <SelectTrigger className="bg-background border border-input text-sm h-9 rounded-md">
                  <SelectValue placeholder="Pilih group..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_GROUP}>Tanpa group (tidak ada permission)</SelectItem>
                  {groups.map((g) => (
                    <SelectItem key={g.id} value={String(g.id)}>
                      {g.name} {g.isSystem ? "• System" : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-foreground">
                Domain Assignment
              </label>
              <SearchableSelectMulti
                options={domains.map((d) => ({ id: d.id, label: d.host }))}
                selectedIds={form.domainIds}
                onChange={(ids) => setForm({ ...form, domainIds: ids })}
                placeholder="Pilih domain..."
              />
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
