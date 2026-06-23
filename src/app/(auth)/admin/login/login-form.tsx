"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Mail, Lock, Loader2, AlertCircle, Eye, EyeOff } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { appToast } from "@/lib/toast";

export function LoginForm({ next }: { next: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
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
        appToast.success("Login berhasil");
        router.push(next);
        router.refresh();
        return;
      }

      const data = (await res.json().catch(() => ({}))) as { error?: string };
      const msg = data.error ?? "Email atau password salah.";
      setError(msg);
      appToast.error(msg);
    } catch {
      const msg = "Kesalahan jaringan, periksa koneksi Anda.";
      setError(msg);
      appToast.error(msg);
    } finally {
      setPending(false);
    }
  }

  return (
    <Card className="w-full border border-border shadow-lg bg-card rounded-2xl">
      <CardHeader className="space-y-1.5 p-6">
        <div className="flex items-center gap-2 mb-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary border border-primary/20 shrink-0">
            <Lock className="h-4 w-4" />
          </div>
          <span className="text-[10px] font-bold text-primary tracking-widest uppercase">
            Autentikasi
          </span>
        </div>
        <CardTitle className="text-2xl font-extrabold tracking-tight text-foreground">Admin Login</CardTitle>
        <CardDescription className="text-xs text-muted-foreground">
          Masukkan email dan password untuk mengakses konsol administrator.
        </CardDescription>
      </CardHeader>
      <CardContent className="p-6 pt-0">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <label className="text-xs font-semibold text-foreground leading-none" htmlFor="email">
              Email
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="superadmin@gmail.com"
                autoComplete="email"
                className="bg-background border border-input focus-visible:ring-primary/20 focus-visible:border-primary transition-all pl-10 h-10 text-sm rounded-xl"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={pending}
              />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-xs font-semibold text-foreground leading-none" htmlFor="password">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                autoComplete="current-password"
                className="bg-background border border-input focus-visible:ring-primary/20 focus-visible:border-primary transition-all pl-10 pr-10 h-10 text-sm rounded-xl"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={pending}
              />
              <button
                type="button"
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                onClick={() => setShowPassword(!showPassword)}
                tabIndex={-1}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          {error ? (
            <div className="flex items-center gap-2 rounded-lg bg-destructive/10 p-3 text-xs text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <p className="font-medium">{error}</p>
            </div>
          ) : null}
          <Button
            type="submit"
            className="w-full"
            size="lg"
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
