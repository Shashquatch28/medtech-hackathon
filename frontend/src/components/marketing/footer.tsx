import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { site } from "@/config/site";

const COLS: { title: string; links: { label: string; href: string; external?: boolean }[] }[] = [
  { title: "Product", links: [{ label: "How it works", href: "/about#how" }, { label: "Features", href: "/about#features" }, { label: "Safety", href: "/about#safety" }, { label: "Roadmap", href: "/about#roadmap" }] },
  { title: "App", links: [{ label: "Dashboard", href: "/" }, { label: "New screening", href: "/screen" }, { label: "Review queue", href: "/review" }] },
  { title: "Resources", links: [{ label: "Technical blueprint", href: site.links.blueprint, external: true }, { label: "Feature list", href: site.links.features, external: true }, { label: "Source code", href: site.links.repo, external: true }] },
];

export function Footer() {
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto max-w-6xl px-5 pb-8 pt-12">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Logo />
            <p className="mt-3 max-w-xs text-body text-muted">{site.tagline}</p>
          </div>
          {COLS.map((c) => (
            <nav key={c.title} aria-label={c.title}>
              <h2 className="text-overline uppercase text-subtle">{c.title}</h2>
              <ul className="mt-2 space-y-0.5">
                {c.links.map((l) => (
                  <li key={l.label}>
                    {l.external ? (
                      <a href={l.href} target="_blank" rel="noreferrer" className="inline-flex min-h-8 items-center text-body text-muted transition-colors hover:text-ink">{l.label}<span className="sr-only"> (opens in a new tab)</span>&nbsp;↗</a>
                    ) : (
                      <Link href={l.href} className="inline-flex min-h-8 items-center text-body text-muted transition-colors hover:text-ink">{l.label}</Link>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <p className="mt-10 rounded-xl border border-line bg-paper p-4 text-caption text-muted">
          <b className="font-semibold text-ink">Medical disclaimer.</b> RetinaProof is a research prototype and a screening aid, not a diagnostic device, and has not been cleared by any regulator. Demo outputs on this site come from a placeholder model. Fundus photographs: National Eye Institute, National Institutes of Health (public domain).
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5 text-caption text-subtle">
          <span>© 2026 {site.name}. Built at the MedTech Hackathon.</span>
          <span className="font-mono">v0.1 · EfficientNet-B0 · late fusion</span>
        </div>
      </div>
    </footer>
  );
}
