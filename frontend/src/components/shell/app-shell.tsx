"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowUpRight, ChevronRight, Command, Plus, ScanEye, Search, Activity, ShieldAlert, Hourglass } from "lucide-react";
import { Logo, LogoMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { LiveDot } from "@/components/ui/badge";
import { Toaster } from "@/components/ui/toast";
import { CommandMenu } from "@/components/shell/command-menu";
import { ApiStatusPill } from "@/components/shell/api-status";
import { APP_NAV } from "@/config/nav";
import { site } from "@/config/site";
import { useHotkey } from "@/hooks/use-hotkey";
import { useScreenings } from "@/lib/store";
import { statsOf } from "@/lib/selectors";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

export function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const all = useScreenings();
  const stats = React.useMemo(() => statsOf(all), [all]);
  const [cmd, setCmd] = React.useState(false);

  useHotkey(["mod+k", "/"], (e) => { e.preventDefault(); setCmd((o) => !o); });
  // "g" then a nav key (d / n / r), like GitHub / Linear.
  const gPressed = React.useRef(0);
  useHotkey("g", () => { gPressed.current = Date.now(); });
  useHotkey(APP_NAV.map((n) => n.key), (e) => {
    if (Date.now() - gPressed.current > 900) return;
    const item = APP_NAV.find((n) => n.key === e.key.toLowerCase());
    if (item) { e.preventDefault(); router.push(item.href); }
  });

  return (
    <div className="min-h-dvh lg:pl-[256px]">
      <Sidebar path={path} pending={stats.pending} stats={stats} onSearch={() => setCmd(true)} />
      <div className="flex min-h-dvh flex-col">
        <Topbar path={path} onSearch={() => setCmd(true)} />
        <main className="mx-auto w-full max-w-[1320px] flex-1 px-4 pb-32 pt-6 sm:px-6 lg:px-10 lg:pb-14 lg:pt-8">{children}</main>
        <footer className="no-print hidden border-t border-line/70 px-10 py-4 text-xs text-subtle lg:flex lg:items-center lg:justify-between">
          <span>Screening aid, not a diagnosis. Every result needs clinical confirmation.</span>
          <span className="flex items-center gap-3">
            <span>Press <Kbd>⌘</Kbd> <Kbd>K</Kbd> to search · <Kbd>g</Kbd> then <Kbd>n</Kbd> for a new screening</span>
          </span>
        </footer>
      </div>
      <MobileTabBar path={path} pending={stats.pending} onSearch={() => setCmd(true)} />
      <CommandMenu open={cmd} onOpenChange={setCmd} />
      <Toaster />
    </div>
  );
}

/* ------------------------------------------------------------------ sidebar */
function Sidebar({ path, pending, stats, onSearch }: { path: string; pending: number; stats: ReturnType<typeof statsOf>; onSearch: () => void }) {
  return (
    <aside className="no-print fixed inset-y-0 left-0 z-40 hidden w-[256px] flex-col overflow-hidden bg-ink-950 text-white lg:flex">
      {/* atmosphere */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -left-24 -top-24 size-72 rounded-full bg-teal-500/20 blur-3xl" />
        <div className="absolute -right-28 top-40 size-56 rounded-full bg-retina/15 blur-3xl" />
        <div className="bg-noise absolute inset-0 opacity-[0.18] mix-blend-overlay" />
      </div>

      <div className="relative flex h-16 items-center px-5">
        <Link href="/dashboard" aria-label="RetinaProof dashboard"><Logo dark /></Link>
        <span className="ml-auto rounded-md bg-white/8 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white/60 ring-1 ring-inset ring-white/10">Clinic</span>
      </div>

      <div className="relative px-3">
        <button onClick={onSearch} className="group flex h-10 w-full items-center gap-2.5 rounded-lg bg-white/6 px-3 text-left text-[13px] text-white/55 ring-1 ring-inset ring-white/10 transition hover:bg-white/10 hover:text-white/80">
          <Search className="size-4" />
          <span className="flex-1">Search…</span>
          <Kbd dark>⌘</Kbd><Kbd dark>K</Kbd>
        </button>
      </div>

      <nav className="relative mt-5 space-y-0.5 px-3" aria-label="Main">
        <div className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/35">Workspace</div>
        {APP_NAV.map((n) => {
          const on = n.match(path);
          const Icon = n.icon;
          return (
            <Link key={n.href} href={n.href} aria-current={on ? "page" : undefined}
              className={cn("group relative flex h-10 items-center gap-3 rounded-lg px-3 text-[13.5px] font-medium transition-colors", on ? "text-white" : "text-white/60 hover:bg-white/5 hover:text-white")}>
              {on && <motion.span layoutId="side-active" className="absolute inset-0 rounded-lg bg-white/10 ring-1 ring-inset ring-white/10" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
              {on && <motion.span layoutId="side-bar" className="absolute -left-3 top-2 bottom-2 w-[3px] rounded-r-full bg-teal-400" />}
              <Icon className={cn("relative size-[18px]", on ? "text-teal-300" : "")} />
              <span className="relative flex-1">{n.label}</span>
              {n.href === "/review" && pending > 0 ? (
                <span className="relative grid h-5 min-w-5 place-items-center rounded-full bg-defer px-1.5 text-[11px] font-bold text-white num shadow-[0_0_12px_rgb(217_119_6/0.6)]">{pending}</span>
              ) : (
                <span className="relative hidden items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 xl:flex"><Kbd dark>g</Kbd><Kbd dark>{n.key}</Kbd></span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="relative mt-7 px-6">
        <div className="pb-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/35">Workload</div>
        <dl className="space-y-2.5 text-[13px]">
          <SideStat icon={Activity} label="Screenings" value={stats.total} />
          <SideStat icon={ShieldAlert} label="Referable" value={stats.referable} color="#f87171" />
          <SideStat icon={Hourglass} label="Awaiting review" value={stats.pending} color="#fbbf24" />
        </dl>
      </div>

      <div className="relative mt-auto space-y-3 p-3">
        <div className="rounded-xl bg-white/5 p-3.5 ring-1 ring-inset ring-white/10">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-white/45">
            <LiveDot color={api.mode === "mock" ? "#fbbf24" : "#2dd4bf"} /> Inference
          </div>
          <div className="mt-1.5 text-[13px] font-semibold">{api.mode === "mock" ? "Mock API" : "FastAPI · live"}</div>
          <div className="mt-0.5 text-[11px] leading-snug text-white/50">EfficientNet-B0 · MC-dropout · Grad-CAM++ {api.mode === "mock" && "(placeholder outputs)"}</div>
        </div>
        <div className="flex items-center gap-3 rounded-xl px-2 py-1.5">
          <span className="grid size-9 place-items-center rounded-full bg-gradient-to-br from-teal-400 to-teal-700 text-xs font-bold ring-2 ring-white/10">PH</span>
          <div className="min-w-0 flex-1 leading-tight">
            <div className="truncate text-[13px] font-semibold">{site.workspace.clinic}</div>
            <div className="text-[11px] text-white/50">{site.workspace.role}</div>
          </div>
          <Link href="/" className="grid size-8 place-items-center rounded-md text-white/50 hover:bg-white/10 hover:text-white" aria-label="Product website" title="Product website">
            <ArrowUpRight className="size-4" />
          </Link>
        </div>
      </div>
    </aside>
  );
}

function SideStat({ icon: Icon, label, value, color }: { icon: React.ElementType; label: string; value: number; color?: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <Icon className="size-3.5 text-white/40" style={color ? { color } : undefined} />
      <dt className="flex-1 text-white/60">{label}</dt>
      <dd className="font-semibold num text-white/90">{value}</dd>
    </div>
  );
}

/* ------------------------------------------------------------------ topbar */
const CRUMB: Record<string, string> = { dashboard: "Dashboard", screen: "New screening", review: "Review queue", risk: "Risk & what-if", report: "Report & referral" };

function Crumbs({ path }: { path: string }) {
  const seg = path.split("/").filter(Boolean);
  const items: { label: string; href?: string }[] = [];
  if (seg[0] === "result") {
    items.push({ label: "Dashboard", href: "/dashboard" }, { label: seg[1] ?? "", href: seg[2] ? `/result/${seg[1]}` : undefined });
    if (seg[2]) items.push({ label: CRUMB[seg[2]] ?? seg[2] });
  } else if (seg[0]) items.push({ label: CRUMB[seg[0]] ?? seg[0] });
  return (
    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-[13px]">
      <span className="hidden text-subtle sm:inline">{site.workspace.clinic}</span>
      {items.map((c, i) => (
        <React.Fragment key={i}>
          <ChevronRight className="hidden size-3.5 shrink-0 text-faint sm:block" />
          {c.href ? <Link href={c.href} className={cn("truncate text-subtle hover:text-ink", /^scr_/.test(c.label) && "font-mono text-xs")}>{c.label}</Link>
            : <span className={cn("truncate font-semibold text-ink", /^scr_/.test(c.label) && "font-mono text-xs")}>{c.label}</span>}
        </React.Fragment>
      ))}
    </nav>
  );
}

function Topbar({ path, onSearch }: { path: string; onSearch: () => void }) {
  const [scrolled, setScrolled] = React.useState(false);
  React.useEffect(() => {
    const on = () => setScrolled(window.scrollY > 4);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <header className={cn("no-print sticky top-0 z-30 border-b transition-[background-color,border-color,box-shadow] duration-300", scrolled ? "border-line/80 bg-paper/80 shadow-[0_1px_0_rgb(11_31_51/0.02),0_8px_24px_-12px_rgb(11_31_51/0.12)] backdrop-blur-xl" : "border-transparent bg-paper")}>
      <div className="mx-auto flex h-16 max-w-[1320px] items-center gap-3 px-4 sm:px-6 lg:px-10">
        <Link href="/dashboard" className="lg:hidden" aria-label="Dashboard"><LogoMark className="size-8" /></Link>
        <Crumbs path={path} />
        <div className="ml-auto flex items-center gap-2">
          <button onClick={onSearch} className="hidden h-9 w-64 items-center gap-2 rounded-lg border border-line bg-white px-3 text-[13px] text-faint shadow-xs transition hover:border-line-strong hover:text-subtle md:flex xl:w-72">
            <Search className="size-4" /> <span className="flex-1 text-left">Search or jump to…</span>
            <span className="flex items-center gap-0.5"><Kbd><Command className="size-3" /></Kbd><Kbd>K</Kbd></span>
          </button>
          <ApiStatusPill compact className="sm:hidden" />
          <ApiStatusPill className="hidden sm:inline-flex" />
          {!path.startsWith("/screen") && (
            <Button asChild size="sm" className="hidden h-9 sm:inline-flex">
              <Link href="/screen"><Plus /> New screening</Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}

/* ------------------------------------------------------------------ mobile */
function MobileTab({ href, label, icon: Icon, on, badge }: { href: string; label: string; icon: React.ElementType; on: boolean; badge?: number }) {
  return (
    <Link href={href} aria-current={on ? "page" : undefined} className={cn("relative flex flex-1 flex-col items-center gap-1 py-2 text-[10.5px] font-semibold", on ? "text-teal-700" : "text-subtle")}>
      <Icon className="size-5" />
      {label}
      {!!badge && <span className="absolute right-[calc(50%-20px)] top-1 grid h-4 min-w-4 place-items-center rounded-full bg-defer px-1 text-[10px] font-bold text-white num">{badge}</span>}
    </Link>
  );
}

function MobileTabBar({ path, pending, onSearch }: { path: string; pending: number; onSearch: () => void }) {
  const [home, screen, review] = APP_NAV;
  return (
    <nav aria-label="Mobile" className="no-print fixed inset-x-3 bottom-3 z-40 lg:hidden">
      <div className="glass-light flex items-end rounded-2xl px-2 shadow-[0_12px_40px_-8px_rgb(11_31_51/0.3)]">
        <MobileTab href={home.href} label={home.short} icon={home.icon} on={home.match(path)} />
        <MobileTab href={review.href} label={review.short} icon={review.icon} on={review.match(path)} badge={pending} />
        <div className="flex flex-1 justify-center">
          <Link href={screen.href} aria-label="New screening" className={cn("-mt-6 mb-2 grid size-14 place-items-center rounded-2xl bg-teal-700 text-white shadow-[0_10px_24px_-6px_rgb(15_118_110/0.7)] ring-4 ring-paper transition active:scale-95", screen.match(path) && "bg-ink")}>
            <ScanEye className="size-6" />
          </Link>
        </div>
        <button onClick={onSearch} className="flex flex-1 flex-col items-center gap-1 py-2 text-[10.5px] font-semibold text-subtle"><Search className="size-5" /> Search</button>
        <Link href="/" className="flex flex-1 flex-col items-center gap-1 py-2 text-[10.5px] font-semibold text-subtle"><ArrowUpRight className="size-5" /> Website</Link>
      </div>
    </nav>
  );
}
