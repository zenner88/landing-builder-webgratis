"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Mail, Lock, Loader2, AlertCircle } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function LoginForm({ next }: { next: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);

    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, next }),
        redirect: "manual",
      });

      if (res.status === 0 || res.ok || (res.status >= 200 && res.status < 400)) {
        router.push(next);
        router.refresh();
        return;
      }

      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setError(data.error ?? "Email atau password salah.");
    } catch {
      setError("Kesalahan jaringan, periksa koneksi Anda.");
    } finally {
      setPending(false);
    }
  }

  return (
    <Card className="w-full border-zinc-200/80 dark:border-zinc-800 shadow-xl shadow-zinc-200/50 dark:shadow-none bg-white/70 dark:bg-zinc-900/70 backdrop-blur-md">
      <CardHeader className="space-y-1">
        <div className="flex items-center gap-2 mb-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-100 dark:bg-violet-900/30 text-violet-600 dark:text-violet-400">
            <Lock className="h-4 w-4" />
          </div>
          <span className="text-xs font-semibold text-violet-600 dark:text-violet-400 tracking-wider uppercase">
            Autentikasi
          </span>
        </div>
        <CardTitle className="text-2xl font-bold tracking-tight">Admin Login</CardTitle>
        <CardDescription className="text-zinc-500 dark:text-zinc-400">
          Masukkan email dan password untuk mengakses konsol administrator.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium leading-none" htmlFor="email">
              Email
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="superadmin@gmail.com"
                autoComplete="email"
                className="bg-white/50 dark:bg-zinc-950/50 border-zinc-200 focus-visible:ring-violet-600 focus-visible:border-violet-600 transition-all pl-10"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={pending}
              />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium leading-none" htmlFor="password">
              Password
            </label>
            <Input
              id="password"
              name="password"
              type="password"
              placeholder="••••••••"
              autoComplete="current-password"
              className="bg-white/50 dark:bg-zinc-950/50 border-zinc-200 focus-visible:ring-violet-600 focus-visible:border-violet-600 transition-all"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              disabled={pending}
            />
          </div>
          {error ? (
            <div className="flex items-center gap-2 rounded-lg bg-destructive/10 p-3 text-xs text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <p className="font-medium">{error}</p>
            </div>
          ) : null}
          <Button
            type="submit"
            className="w-full bg-violet-600 hover:bg-violet-700 text-white shadow-lg shadow-violet-600/20 transition-all"
            disabled={pending}
          >
            {pending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Memverifikasi...
              </>
            ) : (
              "Sign In"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
