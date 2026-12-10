"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CornerDownLeft, Globe, ImageIcon, RotateCcw, Search, TriangleAlert, type LucideIcon } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Kbd } from "@/components/ui/kbd";
import { toast } from "@/components/ui/toast";
import { APP_NAV, SAMPLES } from "@/config/nav";
import { api } from "@/lib/api";
import { screeningStore, useScreenings } from "@/lib/store";
import { OUTCOME, outcomeOf } from "@/lib/selectors";
import { SEVERITY } from "@/lib/clinical";
import { cn } from "@/lib/utils";

type Cmd = { id: string; group: string; label: string; hint?: string; icon?: LucideIcon; thumb?: string; tone?: string; keywords?: string; run: () => void };

/** ⌘K palette: jump to any page or screening, load a demo sample, reset demo data. */
export function CommandMenu({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const router = useRouter();
  const all = useScreenings();
  const [q, setQ] = React.useState("");
  const [active, setActive] = React.useState(0);
  const listRef = React.useRef<HTMLDivElement>(null);

  const go = React.useCallback((href: string) => { onOpenChange(false); router.push(href); }, [onOpenChange, router]);

  const cmds = React.useMemo<Cmd[]>(() => [
    ...APP_NAV.map((n) => ({ id: `nav-${n.href}`, group: "Go to", label: n.label, icon: n.icon, hint: n.href, run: () => go(n.href) })),
    { id: "nav-site", group: "Go to", label: "Product website", icon: Globe, hint: "/", run: () => go("/") },
    ...SAMPLES.map((s) => ({ id: `sample-${s.id}`, group: "Try a demo sample", label: `Screen sample: ${s.label}`, hint: s.hint, thumb: `/samples/${s.file}`, keywords: "demo sample upload", run: () => go(`/screen?sample=${s.id}`) })),
    ...all.map((s) => {
      const o = outcomeOf(s);
      const sev = s.result.dr_grade.severity;
      return {
        id: `scr-${s.id}`, group: "Screenings", label: s.patient_ref, hint: `${s.id} · ${s.result.uncertainty.defer ? "Deferred" : `ICDR ${sev} ${SEVERITY[sev].label}`}`,
        thumb: s.image_url, tone: OUTCOME[o].color, keywords: `${s.id} ${OUTCOME[o].label}`, run: () => go(`/result/${s.id}`),
      };
    }),
    ...(api.mode === "mock" ? [{ id: "act-reset", group: "Actions", label: "Reset demo data", icon: RotateCcw, hint: "Restore the seed screenings", run: () => { screeningStore.reset(); onOpenChange(false); toast.info("Demo data restored", "Seed screenings are back on the dashboard."); } }] : []),
  ], [all, go, onOpenChange]);

  const filtered = React.useMemo(() => {
    const tokens = q.toLowerCase().trim().split(/\s+/).filter(Boolean);
    if (!tokens.length) return cmds.filter((c) => c.group !== "Screenings").concat(cmds.filter((c) => c.group === "Screenings").slice(0, 5));
    return cmds.filter((c) => { const hay = `${c.label} ${c.hint ?? ""} ${c.keywords ?? ""} ${c.group}`.toLowerCase(); return tokens.every((t) => hay.includes(t)); });
  }, [cmds, q]);
  // Render order == keyboard order: group by first appearance.
  const groups = React.useMemo(() => [...new Set(filtered.map((c) => c.group))], [filtered]);
  const ordered = React.useMemo(() => groups.flatMap((g) => filtered.filter((c) => c.group === g)), [groups, filtered]);

  React.useEffect(() => { setActive(0); }, [q, open]);
  React.useEffect(() => { if (!open) setQ(""); }, [open]);
  React.useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-idx="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, ordered.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === "Enter") { e.preventDefault(); ordered[active]?.run(); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl" onKeyDown={onKey} aria-describedby="cmd-desc">
        <DialogTitle className="sr-only">Command menu</DialogTitle>
        <DialogDescription id="cmd-desc" className="sr-only">Search pages, screenings and actions</DialogDescription>
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search className="size-5 text-subtle" />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search screenings, pages, samples…"
            className="h-14 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-faint"
            role="combobox"
            aria-expanded
            aria-controls="cmd-list"
            aria-activedescendant={ordered[active] ? `cmd-${ordered[active].id}` : undefined}
          />
          <Kbd>esc</Kbd>
        </div>
        <div ref={listRef} id="cmd-list" role="listbox" className="max-h-[min(60vh,460px)] overflow-y-auto p-2">
          {filtered.length === 0 && (
            <div className="grid place-items-center gap-1 py-12 text-center text-sm text-muted">
              <TriangleAlert className="size-5 text-faint" />
              Nothing matches &ldquo;{q}&rdquo;
            </div>
          )}
          {groups.map((g) => (
            <div key={g} className="mb-1">
              <div className="px-2.5 pb-1 pt-2.5 text-[11px] font-semibold uppercase tracking-wider text-faint">{g}</div>
              {ordered.map((c, i) => ({ c, i })).filter(({ c }) => c.group === g).map(({ c, i }) => {
                const on = i === active;
                const Icon = c.icon ?? ArrowRight;
                return (
                  <button
                    key={c.id}
                    id={`cmd-${c.id}`}
                    data-idx={i}
                    role="option"
                    aria-selected={on}
                    onMouseMove={() => setActive(i)}
                    onClick={c.run}
                    className={cn("flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left", on ? "bg-teal-50 text-ink" : "text-ink/90")}
                  >
                    {c.thumb ? (
                      <span className="relative size-8 shrink-0 overflow-hidden rounded-md bg-viewer ring-1 ring-line">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={c.thumb} alt="" className="size-full object-cover" />
                        {c.tone && <span className="absolute bottom-0.5 right-0.5 size-2 rounded-full ring-2 ring-white" style={{ background: c.tone }} />}
                      </span>
                    ) : (
                      <span className={cn("grid size-8 shrink-0 place-items-center rounded-md ring-1 ring-inset", on ? "bg-white text-teal-700 ring-teal-200" : "bg-surface-2 text-muted ring-line")}>
                        <Icon className="size-4" />
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{c.label}</span>
                      {c.hint && <span className="block truncate text-xs text-subtle">{c.hint}</span>}
                    </span>
                    {on && <CornerDownLeft className="size-4 text-teal-700" />}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        <div className="flex items-center gap-4 border-t border-line bg-surface-2/60 px-4 py-2.5 text-[11px] text-subtle">
          <span className="flex items-center gap-1.5"><Kbd>↑</Kbd><Kbd>↓</Kbd> move</span>
          <span className="flex items-center gap-1.5"><Kbd>↵</Kbd> open</span>
          <span className="ml-auto flex items-center gap-1.5"><ImageIcon className="size-3.5" /> {all.length} screenings on this device</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
