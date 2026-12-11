"use client";
import * as React from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";
import { ArrowUpRight, ChevronRight, Search } from "lucide-react";
import { Logo, LogoMark } from "@/components/brand/logo";
import { Kbd } from "@/components/ui/kbd";
import { Toaster } from "@/components/ui/toast";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { ApiStatusPill } from "@/components/shell/api-status";
import { APP_NAV } from "@/config/nav";
import { site } from "@/config/site";
import { useHotkey } from "@/hooks/use-hotkey";
import { useHydrated } from "@/hooks/use-hydrated";
import { useScreenings } from "@/lib/store";
import { isPendingReview } from "@/lib/selectors";
import { cn } from "@/lib/utils";

/* The command menu (and its dialog) is not needed for first paint: fetch it when the
   browser is idle, or immediately on first use. */
const loadCommandMenu = () => import("@/components/shell/command-menu");
const CommandMenu = dynamic(() => loadCommandMenu().then((m) => m.CommandMenu), { ssr: false });

export function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const all = useScreenings();
  const hydrated = useHydrated();
  const pending = hydrated ? all.filter(isPendingReview).length : 0;
  const [cmd, setCmd] = React.useState(false);
  const [cmdMounted, setCmdMounted] = React.useState(false);
  const openCmd = React.useCallback(() => { setCmdMounted(true); setCmd(true); }, []);

  React.useEffect(() => {
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 2000));
    const cancel = window.cancelIdleCallback ?? window.clearTimeout;
    const h = idle(() => { void loadCommandMenu(); }, { timeout: 5000 });
    return () => cancel(h);
  }, []);

  useHotkey(["mod+k", "/"], (e) => { e.preventDefault(); setCmdMounted(true); setCmd((o) => !o); });
  // "g" then d / n / r jumps between sections.
  const gAt = React.useRef(0);
  useHotkey("g", () => { gAt.current = Date.now(); });
  useHotkey(APP_NAV.map((n) => n.key), (e) => {
    if (Date.now() - gAt.current > 900) return;
    const item = APP_NAV.find((n) => n.key === e.key.toLowerCase());
    if (item) { e.preventDefault(); router.push(item.href); }
  });

  return (
    <div className="min-h-dvh lg:pl-[232px] print:pl-0">
      <a href="#main" className="sr-only z-[80] rounded-lg bg-surface px-3 py-2 text-label shadow-overlay focus:not-sr-only focus:fixed focus:left-3 focus:top-3">Skip to content</a>
      <Sidebar path={path} pending={pending} onSearch={openCmd} />
      <div className="flex min-h-dvh flex-col">
        <Topbar path={path} onSearch={openCmd} />
        <main id="main" className="print-reset mx-auto w-full max-w-[1240px] flex-1 px-4 pb-28 pt-6 sm:px-6 lg:px-8 lg:pb-12">{children}</main>
        <footer className="no-print hidden border-t border-line px-8 py-3.5 text-caption text-subtle lg:flex lg:items-center lg:justify-between">
          <span>Screening aid, not a diagnosis. Every result needs clinical confirmation.</span>
          <span className="flex items-center gap-1.5"><Kbd>⌘</Kbd><Kbd>K</Kbd> search · <Kbd>g</Kbd><Kbd>n</Kbd> new screening</span>
        </footer>
      </div>
      <MobileTabBar path={path} pending={pending} />
      {cmdMounted && <CommandMenu open={cmd} onOpenChange={setCmd} />}
      <Toaster />
    </div>
  );
}

/* ------------------------------------------------------------------ sidebar */
function Sidebar({ path, pending, onSearch }: { path: string; pending: number; onSearch: () => void }) {
  return (
    <aside className="no-print fixed inset-y-0 left-0 z-40 hidden w-[232px] flex-col border-r border-line bg-surface lg:flex" aria-label="Sidebar">
      <div className="flex h-14 items-center px-4">
        <Link href="/" aria-label="RetinaProof dashboard" className="rounded-lg"><Logo /></Link>
      </div>

      <div className="px-3">
        <button onClick={onSearch} className="flex h-8 w-full items-center gap-2 rounded-lg border border-line bg-paper px-2.5 text-left text-label text-subtle transition-colors hover:border-line-strong hover:bg-surface">
          <Search className="size-4" aria-hidden />
          <span className="flex-1">Search</span>
          <Kbd>⌘K</Kbd>
        </button>
      </div>

      <nav className="mt-4 px-3" aria-label="Main">
        <ul className="space-y-0.5">
          {APP_NAV.map((n) => {
            const on = n.match(path);
            const Icon = n.icon;
            const showBadge = n.href === "/review" && pending > 0;
            return (
              <li key={n.href}>
                <Link
                  href={n.href}
                  aria-current={on ? "page" : undefined}
                  aria-label={showBadge ? `${n.label}, ${pending} deferred ${pending === 1 ? "case" : "cases"} awaiting review` : undefined}
                  className={cn(
                    "group relative flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-label transition-colors",
                    on ? "bg-teal-50 font-semibold text-teal-800" : "text-muted hover:bg-surface-2 hover:text-ink active:bg-surface-3",
                  )}
                >
                  <span aria-hidden className={cn("absolute -left-3 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-primary transition-opacity", on ? "opacity-100" : "opacity-0")} />
                  <Icon className={cn("size-[18px]", on ? "text-teal-700" : "text-subtle group-hover:text-ink")} aria-hidden />
                  <span className="flex-1">{n.label}</span>
                  {showBadge && (
                    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-defer px-1.5 text-caption font-semibold text-white" aria-hidden>{pending}</span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="mt-auto space-y-2 border-t border-line p-3">
        <div className="flex items-center gap-2.5 rounded-lg px-1.5 py-1">
          <span className="grid size-8 place-items-center rounded-full bg-teal-50 text-caption font-semibold text-teal-800" aria-hidden>PH</span>
          <div className="min-w-0 flex-1 leading-tight">
            <div className="truncate text-label font-semibold text-ink">{site.workspace.clinic}</div>
            <div className="text-caption text-subtle">{site.workspace.role}</div>
          </div>
          <Link href="/about" className="grid size-8 place-items-center rounded-lg text-subtle transition-colors hover:bg-surface-2 hover:text-ink" aria-label="About RetinaProof">
            <ArrowUpRight className="size-4" />
          </Link>
        </div>
      </div>
    </aside>
  );
}

/* ------------------------------------------------------------------ topbar */
const CRUMB: Record<string, string> = { screen: "New screening", review: "Review queue", risk: "Risk & what-if", report: "Report & referral" };

function Crumbs({ path }: { path: string }) {
  const seg = path.split("/").filter(Boolean);
  const items: { label: string; href?: string; mono?: boolean }[] = [];
  if (seg[0] === "result") {
    items.push({ label: "Dashboard", href: "/" }, { label: seg[1] ?? "", href: seg[2] ? `/result/${seg[1]}` : undefined, mono: true });
    if (seg[2]) items.push({ label: CRUMB[seg[2]] ?? seg[2] });
  } else if (seg[0]) {
    items.push({ label: "Dashboard", href: "/" }, { label: CRUMB[seg[0]] ?? seg[0] });
  } else items.push({ label: "Dashboard" });
  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="flex min-w-0 items-center gap-1 text-label">
        {items.map((c, i) => (
          <li key={i} className="flex min-w-0 items-center gap-1">
            {i > 0 && <ChevronRight className="size-3.5 shrink-0 text-faint" aria-hidden />}
            {c.href ? (
              <Link href={c.href} className={cn("inline-flex min-h-6 min-w-6 items-center truncate rounded text-subtle transition-colors hover:text-ink", c.mono && "font-mono text-caption")}>{c.label}</Link>
            ) : (
              <span aria-current="page" className={cn("truncate font-medium text-ink", c.mono && "font-mono text-caption")}>{c.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

function Topbar({ path, onSearch }: { path: string; onSearch: () => void }) {
  return (
    <header className="no-print sticky top-0 z-30 border-b border-line bg-surface">
      <div className="mx-auto flex h-14 max-w-[1240px] items-center gap-3 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="rounded-lg lg:hidden" aria-label="Dashboard"><LogoMark className="size-7" /></Link>
        <Crumbs path={path} />
        <div className="ml-auto flex items-center gap-2">
          <button onClick={onSearch} className="hidden h-8 w-60 items-center gap-2 rounded-lg border border-line bg-paper px-2.5 text-label text-subtle transition-colors hover:border-line-strong hover:bg-surface md:flex lg:hidden xl:flex">
            <Search className="size-4" aria-hidden /> <span className="flex-1 text-left">Search screenings…</span>
            <Kbd>⌘K</Kbd>
          </button>
          <button onClick={onSearch} className="grid size-8 place-items-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-ink md:hidden" aria-label="Search">
            <Search className="size-4" />
          </button>
          <ThemeToggle />
          <ApiStatusPill compact className="sm:hidden" />
          <ApiStatusPill className="hidden sm:inline-flex" />
        </div>
      </div>
    </header>
  );
}

/* ------------------------------------------------------------------ mobile */
function MobileTabBar({ path, pending }: { path: string; pending: number }) {
  return (
    <nav aria-label="Main" className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
      <ul className="mx-auto flex max-w-md">
        {APP_NAV.map((n) => {
          const on = n.match(path);
          const Icon = n.icon;
          const badge = n.href === "/review" && pending > 0;
          return (
            <li key={n.href} className="flex-1">
              <Link href={n.href} aria-current={on ? "page" : undefined}
                aria-label={badge ? `${n.label}, ${pending} awaiting review` : undefined}
                className={cn("relative flex h-14 flex-col items-center justify-center gap-0.5 text-caption font-medium transition-colors", on ? "text-teal-800" : "text-subtle hover:text-ink")}>
                <span aria-hidden className={cn("absolute inset-x-6 top-0 h-0.5 rounded-b-full bg-primary transition-opacity", on ? "opacity-100" : "opacity-0")} />
                <Icon className="size-5" aria-hidden />
                {n.short}
                {badge && <span aria-hidden className="absolute left-[calc(50%+6px)] top-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-defer px-1 text-[10px] font-semibold text-white">{pending}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
