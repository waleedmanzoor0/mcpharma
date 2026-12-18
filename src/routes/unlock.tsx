import { createFileRoute, redirect, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { ArrowRight, Check, Eye, EyeOff, Loader2, LockKeyhole, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getGateStatus, unlockWorkspace } from "@/lib/gate.functions";
import logoUrl from "@/assets/logo.jpg";

export const Route = createFileRoute("/unlock")({
  beforeLoad: async () => { if ((await getGateStatus()).unlocked) throw redirect({ to: "/" }); },
  head: () => ({ meta: [
    { title: "Private entrance — MC Pharma" },
    { name: "description", content: "Private access to the MC Pharma workspace." },
    { property: "og:title", content: "Private entrance — MC Pharma" },
    { property: "og:description", content: "Private access to the MC Pharma workspace." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
    { name: "robots", content: "noindex, nofollow" },
  ] }),
  component: Unlock,
});

function Unlock() {
  const router = useRouter();
  const unlock = useServerFn(unlockWorkspace);
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [entered, setEntered] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setError("");
    try {
      const result = await unlock({ data: { password } });
      if (!result.ok) { setError(result.limited ? "Too many attempts. Please try again in 15 minutes." : "That password isn’t correct. Please try again."); setBusy(false); return; }
      setPassword(""); setEntered(true);
      await new Promise((resolve) => setTimeout(resolve, 650));
      await router.navigate({ to: "/" });
    } catch { setError("Unable to unlock right now. Please try again."); setBusy(false); }
  }
  return (
    <main className={"private-entrance font-sans " + (entered ? "entrance-unlocked" : "")}>
      <div className="entrance-grid" aria-hidden="true" />
      <header className="relative z-10 flex items-center justify-between gap-4 px-6 py-6 sm:px-10">
        <div className="flex items-center gap-3"><img src={logoUrl} alt="MC Pharma" className="h-11 w-11 rounded-md bg-card object-contain p-1" /><span className="text-sm font-bold">MC PHARMA</span></div>
        <span className="flex items-center gap-2 text-xs text-workspace-sidebar-muted"><ShieldCheck className="h-4 w-4" />Private workspace</span>
      </header>
      <section className="entrance-content relative z-10 mx-auto flex w-full max-w-md flex-col items-center px-6 pb-10 text-center">
        <div className="vault-emblem mb-8" aria-hidden="true"><div className="vault-ring" /><div className="vault-ring vault-ring-inner" /><div className="vault-center">{entered ? <Check className="h-9 w-9" /> : <LockKeyhole className="h-9 w-9" />}</div></div>
        <p className="mb-3 text-xs font-semibold text-entrance-accent">MC PHARMACEUTICAL WHOLESALE</p>
        <form onSubmit={submit} className="mt-9 w-full text-left">
          <label htmlFor="workspace-password" className="mb-2 block text-xs font-semibold">Workspace password</label>
          <div className="entrance-input flex items-center gap-3 rounded-md border px-3 focus-within:ring-2 focus-within:ring-entrance-accent">
            <LockKeyhole className="h-4 w-4 shrink-0 text-workspace-sidebar-muted" />
            <input id="workspace-password" type={visible ? "text" : "password"} autoComplete="current-password" required maxLength={1024} value={password} disabled={busy} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" aria-invalid={!!error} aria-describedby={error ? "password-error" : undefined} className="h-12 w-full min-w-0 bg-transparent text-sm outline-none placeholder:text-workspace-sidebar-muted" />
            <Button type="button" variant="ghost" size="icon" title={visible ? "Hide password" : "Show password"} aria-label={visible ? "Hide password" : "Show password"} className="shrink-0 text-workspace-sidebar-muted hover:bg-entrance-accent/10 hover:text-entrance-accent" onClick={() => setVisible((v) => !v)}>{visible ? <EyeOff /> : <Eye />}</Button>
          </div>
          <div className="min-h-10 py-2">{error && <p id="password-error" role="alert" className="text-xs text-entrance-error">{error}</p>}</div>
          <Button type="submit" disabled={busy} className="entrance-submit h-12 w-full justify-between px-4">{entered ? "Welcome back" : busy ? "Unlocking…" : "Unlock workspace"}{entered ? <Check /> : busy ? <Loader2 className="animate-spin" /> : <ArrowRight />}</Button>
        </form>
      </section>
      <footer className="relative z-10 px-6 pb-6 text-center text-xs text-workspace-sidebar-muted"><LockKeyhole className="mr-2 inline h-3 w-3" />MC Pharmaceutical Wholesale Ltd.</footer>
    </main>
  );
}