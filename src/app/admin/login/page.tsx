import { LoginForm } from "./login-form";
import { Globe, Cpu, Sparkles } from "lucide-react";

type SearchParams = Record<string, string | string[] | undefined>;

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const nextRaw = params.next;
  const next = typeof nextRaw === "string" ? nextRaw : "/admin";

  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-12 overflow-hidden bg-background">
      {/* Left pane: Marketing and visual branding */}
      <div className="relative hidden flex-col justify-between bg-zinc-950 p-10 text-white lg:col-span-5 lg:flex border-r border-zinc-800">
        {/* Background Decorative Gradient Glow */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-indigo-950/40 via-zinc-950 to-zinc-950 -z-10" />
        <div className="absolute top-1/3 left-1/4 h-72 w-72 rounded-full bg-violet-600/10 blur-[100px] -z-10" />
        
        {/* Brand */}
        <div className="flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600 shadow-[0_0_20px_rgba(124,58,237,0.3)]">
            <Globe className="h-5 w-5 text-white" />
          </div>
          <div>
            <span className="font-bold tracking-tight text-lg bg-gradient-to-r from-white via-zinc-200 to-zinc-400 bg-clip-text text-transparent">
              Landing Builder
            </span>
            <span className="text-[10px] block font-medium text-zinc-500 tracking-wider uppercase -mt-1">
              Console Panel
            </span>
          </div>
        </div>

        {/* Feature/Tagline */}
        <div className="space-y-6">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900/60 px-3 py-1 text-xs text-zinc-400">
            <Sparkles className="h-3.5 w-3.5 text-violet-400" />
            <span>Powering local landing pages</span>
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight leading-tight lg:text-5xl">
            Buat landing page berkualitas tinggi dalam hitungan detik.
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed max-w-md">
            Kelola, edit, dan publikasikan kampanye promosi Anda melalui editor visual interaktif. Semua data tersimpan aman dalam database Anda.
          </p>
        </div>

        {/* Footer info */}
        <div className="flex items-center gap-4 text-xs text-zinc-500">
          <div className="flex items-center gap-1">
            <Cpu className="h-3.5 w-3.5 text-zinc-500" />
            <span>v1.0.0</span>
          </div>
          <span>&middot;</span>
          <span>Dua Naga Technology</span>
        </div>
      </div>

      {/* Right pane: Login form */}
      <div className="flex items-center justify-center p-6 sm:p-10 lg:col-span-7 bg-[radial-gradient(ellipse_at_bottom_left,_var(--tw-gradient-stops))] from-zinc-50 via-background to-background dark:from-zinc-900/10 dark:via-background dark:to-background">
        <div className="w-full max-w-sm">
          <LoginForm next={next} />
        </div>
      </div>
    </div>
  );
}
