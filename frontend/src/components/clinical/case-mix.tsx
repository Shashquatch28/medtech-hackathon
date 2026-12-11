import { Hourglass, type LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/feedback";
import { Tooltip } from "@/components/ui/tooltip";
import { api } from "@/lib/api";
import { BAND, SEVERITY } from "@/lib/clinical";
import type { Stats } from "@/lib/selectors";
import type { Band, Severity } from "@/lib/types";
import { cn } from "@/lib/utils";

/* Segmented bars (one whole, split into parts) for the dashboard case mix.
   The severity hues are the app-wide clinical tokens; adjacent grades are close in hue
   (and fail CVD separation as a categorical palette), so identity never rests on colour:
   every block prints its grade or icon, blocks are separated by a 2px surface gap, the
   legend lists name + count, and a screen-reader table carries the numbers. */

type Part = { key: string; name: string; mark: React.ReactNode; count: number; color: string; onDark: boolean; icon?: LucideIcon };

const SEV_ON_DARK: Record<Severity, boolean> = { 0: false, 1: false, 2: false, 3: false, 4: true }; // text ink chosen by contrast

function gradeParts(s: Stats): Part[] {
  return [
    ...([0, 1, 2, 3, 4] as Severity[]).map((g) => ({ key: `g${g}`, name: `${g} · ${SEVERITY[g].label}`, mark: g, count: s.bySeverity[g], color: SEVERITY[g].color, onDark: SEV_ON_DARK[g] })),
    { key: "pending", name: "Awaiting review", mark: null, count: s.pending, color: "var(--color-defer)", onDark: true, icon: Hourglass },
  ];
}
function bandParts(s: Stats): Part[] {
  return (["low", "moderate", "high"] as Band[]).map((b) => ({ key: b, name: `${BAND[b].label} risk`, mark: BAND[b].label, count: s.byBand[b], color: BAND[b].color, onDark: b === "high" }));
}

function SegmentedBar({ title, parts, total }: { title: string; parts: Part[]; total: number }) {
  const shown = parts.filter((p) => p.count > 0);
  const summary = parts.map((p) => `${p.name}: ${p.count}`).join(", ");
  return (
    <figure className="min-w-0">
      <figcaption className="mb-2 flex items-baseline justify-between gap-2 text-label">
        <span className="font-medium text-ink">{title}</span>
        <span className="text-caption text-subtle">n = {total}</span>
      </figcaption>
      <div role="img" aria-label={`${title}. ${summary}.`} className="flex h-7 gap-0.5">
        {shown.map((p) => {
          const share = p.count / total;
          const Icon = p.icon;
          return (
            <Tooltip key={p.key} side="top" wrapperClassName="min-w-1" wrapperStyle={{ flexGrow: p.count, flexBasis: 0 }}
              content={<><b className="font-semibold">{p.name}</b> · {p.count} {p.count === 1 ? "screening" : "screenings"} ({Math.round(share * 100)}%)</>}>
              <span
                className={cn("flex size-full items-center rounded-[4px] px-1.5 text-caption font-semibold", p.onDark ? "text-white" : "text-on-fill")}
                style={{ background: p.color }}
              >
                {/* A block too narrow for its mark prints none; the legend and tooltip carry it. */}
                {share >= (typeof p.mark === "string" ? 0.25 : 0.07) && (Icon ? <Icon className="size-3.5" aria-hidden /> : <span aria-hidden className="whitespace-nowrap">{p.mark}</span>)}
              </span>
            </Tooltip>
          );
        })}
      </div>
      <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5" aria-hidden>
        {parts.map((p) => {
          const Icon = p.icon;
          return (
            <li key={p.key} className={cn("flex items-center gap-1.5 text-caption", p.count === 0 ? "text-subtle" : "text-muted")}>
              <span className="size-2.5 rounded-[3px]" style={{ background: p.color, opacity: p.count === 0 ? 0.35 : 1 }} />
              {Icon && <Icon className="size-3" />}
              {p.name}
              <b className="font-semibold text-ink num">{p.count}</b>
            </li>
          );
        })}
      </ul>
    </figure>
  );
}

/** Dashboard case mix: effective grade (specialist grade when reviewed) and fused-risk band. */
export function CaseMix({ stats, loading }: { stats: Stats; loading: boolean }) {
  return (
    <Card className="mb-6 p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-section text-ink">Case mix</h2>
        <p className="text-caption text-subtle">Specialist grade replaces the AI grade once reviewed{api.mode === "mock" && " · placeholder data"}</p>
      </div>
      {loading ? (
        <div className="grid gap-6 md:grid-cols-2" aria-hidden>
          {[0, 1].map((i) => <div key={i}><Skeleton className="h-4 w-40" /><Skeleton className="mt-2 h-7" /><Skeleton className="mt-2.5 h-3 w-3/4" /></div>)}
        </div>
      ) : stats.total === 0 ? (
        <p className="text-body text-muted">No screenings yet.</p>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          <SegmentedBar title="ICDR grade" parts={gradeParts(stats)} total={stats.total} />
          <SegmentedBar title="Fused risk band" parts={bandParts(stats)} total={stats.total} />
          <table className="sr-only">
            <caption>Case mix counts</caption>
            <thead><tr><th scope="col">Group</th><th scope="col">Screenings</th></tr></thead>
            <tbody>
              {[...gradeParts(stats), ...bandParts(stats)].map((p) => <tr key={p.key}><th scope="row">{p.name}</th><td>{p.count}</td></tr>)}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
