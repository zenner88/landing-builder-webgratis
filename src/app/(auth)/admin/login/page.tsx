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
      <div className="relative hidden flex-col justify-between bg-muted/40 p-12 text-foreground lg:col-span-5 lg:flex border-r border-border">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <Globe className="h-5.5 w-5.5" />
          </div>
          <div>
            <span className="font-extrabold tracking-tight text-xl text-foreground">
              Landing Builder
            </span>
            <span className="text-[10px] block font-bold text-muted-foreground tracking-widest uppercase mt-0.5">
              Console Panel
            </span>
          </div>
        </div>

        {/* Feature/Tagline */}
        <div className="space-y-6">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3.5 py-1.5 text-xs text-foreground backdrop-blur-sm">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            <span className="font-semibold tracking-wide">Powering Local Landing Pages</span>
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight leading-[1.15] lg:text-5xl text-foreground">
            Buat landing page berkualitas tinggi dalam hitungan detik.
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed max-w-md font-normal">
            Kelola, edit, dan publikasikan kampanye promosi Anda melalui editor visual interaktif. Semua data tersimpan aman dalam database Anda.
          </p>
        </div>

        {/* Footer info */}
        <div className="flex items-center gap-4 text-[11px] font-medium text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <Cpu className="h-3.5 w-3.5 text-muted-foreground" />
            <span>v1.0.0</span>
          </div>
          <span>&middot;</span>
          <span>Dua Naga Technology</span>
        </div>
      </div>

      {/* Right pane: Login form */}
      <div className="flex items-center justify-center p-6 sm:p-10 lg:col-span-7 bg-background">
        <div className="w-full max-w-sm">
          <LoginForm next={next} />
        </div>
      </div>
    </div>
  );
}
