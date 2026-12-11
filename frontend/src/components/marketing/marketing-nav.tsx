"use client";
import * as React from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { MARKETING_NAV } from "@/config/nav";
import { ThemeToggle } from "@/components/ui/theme-toggle";

export function MarketingNav() {
  const [open, setOpen] = React.useState(false);
  return (
    <header className="sticky top-0 z-50 border-b border-line bg-surface">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-5">
        <Link href="/about" aria-label="RetinaProof home" className="rounded-lg"><Logo /></Link>
        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
          {MARKETING_NAV.map((n) => (
            <a key={n.href} href={n.href} className="rounded-lg px-2.5 py-1.5 text-label text-muted transition-colors hover:bg-surface-2 hover:text-ink">{n.label}</a>
          ))}
        </nav>
        <ThemeToggle className="ml-auto sm:hidden" />
        <div className="ml-auto hidden items-center gap-2 sm:flex">
          <ThemeToggle />
          <Button asChild variant="ghost" className="hidden lg:inline-flex"><Link href="/">Dashboard</Link></Button>
          <Button asChild variant="secondary"><Link href="/screen">Try a screening</Link></Button>
        </div>
        <button type="button" className="grid size-9 place-items-center rounded-lg text-ink transition-colors hover:bg-surface-2 sm:ml-0 md:hidden" onClick={() => setOpen((o) => !o)} aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="mobile-menu">
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>
      {open && (
        <div id="mobile-menu" className="animate-fade-in border-t border-line bg-surface px-5 py-3 md:hidden">
          {MARKETING_NAV.map((n) => (
            <a key={n.href} href={n.href} onClick={() => setOpen(false)} className="block rounded-lg px-2 py-2.5 text-body text-ink hover:bg-surface-2">{n.label}</a>
          ))}
          <div className="mt-2 grid grid-cols-2 gap-2 border-t border-line pt-3">
            <Button asChild variant="ghost"><Link href="/">Dashboard</Link></Button>
            <Button asChild variant="secondary"><Link href="/screen">Try a screening</Link></Button>
          </div>
        </div>
      )}
    </header>
  );
}
