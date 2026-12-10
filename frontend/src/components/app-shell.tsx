"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, ScanEye, UserRoundSearch, Server, FlaskConical } from "lucide-react";
import { Logo } from "@/components/logo";
import { cn } from "@/lib/utils";
import { useScreenings } from "@/lib/store";
import { api } from "@/lib/api";

const NAV = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard, match: (p: string) => p === "/" },
  { href: "/screen", label: "New screening", icon: ScanEye, match: (p: string) => p.startsWith("/screen") },
  { href: "/review", label: "Review queue", icon: UserRoundSearch, match: (p: string) => p.startsWith("/review") },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const all = useScreenings();
  const pending = all.filter((s) => s.result.uncertainty.defer && s.review?.status !== "done").length;
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="no-print sticky top-0 z-30 border-b border-line bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-3 px-4 sm:gap-6 sm:px-6">
          <Link href="/" aria-label="Home"><Logo /></Link>
          <nav className="flex items-center gap-1">
            {NAV.map(({ href, label, icon: Icon, match }) => (
              <Link key={href} href={href} className={cn("relative flex items-center gap-2 rounded-md px-3 py-2 text-[13px] font-medium text-muted transition-colors hover:bg-surface-2 hover:text-ink", match(path) && "bg-teal-50 text-teal-700 hover:bg-teal-50 hover:text-teal-700")}>
                <Icon className="size-4" />
                <span className="hidden sm:inline">{label}</span>
                {href === "/review" && pending > 0 && (
                  <span className="grid min-w-5 place-items-center rounded-full bg-sev-2 px-1.5 text-[11px] font-bold text-white num">{pending}</span>
                )}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2 text-xs">
            {api.mode === "mock" ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-warning/60 bg-sev-2-bg/60 px-2.5 py-1 font-semibold text-sev-2-fg" title="Responses come from src/mocks. Set NEXT_PUBLIC_API_BASE to use the FastAPI service.">
                <FlaskConical className="size-3.5" /> <span className="hidden sm:inline">Mock API · placeholder data</span><span className="sm:hidden">Mock</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-2.5 py-1 font-semibold text-teal-700"><Server className="size-3.5" /> Live API</span>
            )}
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">{children}</main>
      <footer className="no-print border-t border-line py-4 text-center text-xs text-subtle">
        Screening aid, not a diagnosis. Every result needs clinical confirmation.
      </footer>
    </div>
  );
}

export function PageHeader({ title, desc, children, eyebrow }: { title: React.ReactNode; desc?: React.ReactNode; children?: React.ReactNode; eyebrow?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow && <div className="mb-1 text-xs font-semibold uppercase tracking-wider text-subtle">{eyebrow}</div>}
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {desc && <p className="mt-1 max-w-2xl text-sm text-muted">{desc}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}
