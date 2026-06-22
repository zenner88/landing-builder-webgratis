"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Plus, Pencil, Trash2, Loader2, AlertCircle, UserCog } from "lucide-react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

type UserData = {
  id: number;
  displayName: string;
  email: string;
  superadmin: boolean;
  createdAt: string;
};

type DialogMode = "create" | "edit" | null;

export function UsersClient() {
  const [users, setUsers] = useState<UserData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dialogMode, setDialogMode] = useState<DialogMode>(null);
  const [editUser, setEditUser] = useState<UserData | null>(null);
  const [form, setForm] = useState({ displayName: "", email: "", password: "" });
  const [formError, setFormError] = useState<string | null>(null);
  const [formPending, setFormPending] = useState(false);

  async function loadUsers() {
    try {
      setLoading(true);
      const data = await api<UserData[]>("/api/users");
      setUsers(data);
      setError(null);
    } catch {
      setError("Gagal memuat data users");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadUsers();
  }, []);

  function openCreate() {
    setEditUser(null);
    setForm({ displayName: "", email: "", password: "" });
    setFormError(null);
    setDialogMode("create");
  }

  function openEdit(user: UserData) {
    setEditUser(user);
    setForm({ displayName: user.displayName, email: user.email, password: "" });
    setFormError(null);
    setDialogMode("edit");
  }

  function closeDialog() {
    setDialogMode(null);
    setEditUser(null);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    setFormPending(true);

    try {
      if (dialogMode === "create") {
        const body: { displayName: string; email: string; password?: string } = {
          displayName: form.displayName,
          email: form.email,
        };
        if (form.password) body.password = form.password;
        await api("/api/users", { method: "POST", body });
      } else if (dialogMode === "edit" && editUser) {
        const body: { displayName?: string; email?: string; password?: string } = {};
        if (form.displayName !== editUser.displayName) body.displayName = form.displayName;
        if (form.email !== editUser.email) body.email = form.email;
        if (form.password) body.password = form.password;
        if (Object.keys(body).length === 0) {
          closeDialog();
          return;
        }
        await api(`/api/users/${editUser.id}`, { method: "PATCH", body });
      }
      closeDialog();
      await loadUsers();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Gagal menyimpan user");
    } finally {
      setFormPending(false);
    }
  }

  async function handleDelete(user: UserData) {
    if (!confirm(`Hapus user "${user.displayName}"?`)) return;
    try {
      await api(`/api/users/${user.id}`, { method: "DELETE" });
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus user");
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-zinc-500">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
        Memuat users...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {error ? (
        <div className="flex items-center gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      ) : null}

      <div className="flex justify-end">
        <Button onClick={openCreate} className="bg-violet-600 hover:bg-violet-700 text-white shadow-md shadow-violet-600/10">
          <Plus className="mr-1.5 h-4 w-4" />
          Add User
        </Button>
      </div>

      <Card className="border-zinc-200/80 dark:border-zinc-800 shadow-sm bg-white dark:bg-zinc-900">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg font-bold flex items-center gap-2">
            <UserCog className="h-5 w-5 text-violet-600" />
            Daftar Pengguna
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {users.length === 0 ? (
            <div className="text-center py-10 text-sm text-zinc-500">
              Belum ada pengguna.
            </div>
          ) : (
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {users.map((user) => (
                <div key={user.id} className="flex items-center justify-between px-6 py-4 hover:bg-zinc-50/50 dark:hover:bg-zinc-900/30 transition-colors">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-zinc-900 dark:text-white">
                        {user.displayName}
                      </p>
                      {user.superadmin && (
                        <span className="rounded-md bg-violet-100 dark:bg-violet-900/30 px-2 py-0.5 text-[10px] font-semibold text-violet-700 dark:text-violet-400">
                          Superadmin
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-zinc-500">{user.email}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-zinc-400 hover:text-zinc-900 dark:hover:text-white" onClick={() => openEdit(user)} title="Edit user">
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    {!user.superadmin && (
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-zinc-400 hover:text-destructive" onClick={() => handleDelete(user)} title="Hapus user">
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogMode !== null} onOpenChange={(open) => !open && closeDialog()}>
        <DialogContent className="sm:max-w-md border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-zinc-950 dark:text-white">
              {dialogMode === "create" ? "Tambah User" : "Edit User"}
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-500">
              {dialogMode === "create"
                ? "Tambahkan kredensial untuk pengguna baru."
                : "Ubah data kredensial untuk pengguna ini."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 pt-2">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300" htmlFor="displayName">
                Display Name
              </label>
              <Input
                id="displayName"
                className="bg-white/50 dark:bg-zinc-950/50 border-zinc-200 focus-visible:ring-violet-600 focus-visible:border-violet-600 transition-all text-sm h-9"
                value={form.displayName}
                onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                required
                disabled={formPending}
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300" htmlFor="email">
                Email
              </label>
              <Input
                id="email"
                type="email"
                className="bg-white/50 dark:bg-zinc-950/50 border-zinc-200 focus-visible:ring-violet-600 focus-visible:border-violet-600 transition-all text-sm h-9"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
                disabled={formPending}
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300" htmlFor="password">
                {dialogMode === "create" ? "Password" : "Password (kosongkan jika tidak diubah)"}
              </label>
              <Input
                id="password"
                type="password"
                className="bg-white/50 dark:bg-zinc-950/50 border-zinc-200 focus-visible:ring-violet-600 focus-visible:border-violet-600 transition-all text-sm h-9"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required={dialogMode === "create"}
                disabled={formPending}
              />
            </div>
            {formError ? (
              <div className="flex items-center gap-2 rounded-lg bg-destructive/10 p-3 text-xs text-destructive">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <p className="font-medium">{formError}</p>
              </div>
            ) : null}
            <DialogFooter className="gap-2 sm:gap-0 pt-2 border-t border-zinc-100 dark:border-zinc-800">
              <Button
                type="button"
                variant="ghost"
                onClick={closeDialog}
                disabled={formPending}
                className="text-xs h-9"
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={formPending}
                className="bg-violet-600 hover:bg-violet-700 text-white shadow-md shadow-violet-600/10 text-xs h-9"
              >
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
