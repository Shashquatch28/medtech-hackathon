import { CalendarClock, ClipboardCheck, Hourglass, Send, ShieldAlert, ShieldCheck, SignalHigh, SignalLow, SignalMedium, TriangleAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { SEVERITY, BAND } from "@/lib/clinical";
import { OUTCOME, type Outcome } from "@/lib/selectors";
import type { Band, Severity } from "@/lib/types";
import { cn } from "@/lib/utils";

/* Colour is never the only signal: every clinical badge carries an icon and words. */

/** ICDR grade. Shield-alert = referable (≥2), shield-check = not referable. */
export function SeverityBadge({ severity, className }: { severity: Severity; className?: string }) {
  const m = SEVERITY[severity];
  const Icon = severity >= 2 ? ShieldAlert : ShieldCheck;
  return (
    <Badge tone={m.tone} className={className}>
      <Icon aria-hidden />
      <span>{severity} · {m.label}</span>
    </Badge>
  );
}

const BAND_ICON = { low: SignalLow, moderate: SignalMedium, high: SignalHigh } as const;

/** Fused-risk band. Signal bars encode the level without colour. */
export function BandBadge({ band, className }: { band: Band; className?: string }) {
  const m = BAND[band];
  const Icon = BAND_ICON[band];
  return (
    <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-caption font-medium", className)} style={{ background: m.bg, color: m.fg }}>
      <Icon className="size-3.5" aria-hidden /> {m.label} risk
    </span>
  );
}

/** The model abstained. Solid amber: the loudest badge in the product. */
export function DeferBadge({ className, label = "Deferred" }: { className?: string; label?: string }) {
  return (
    <Badge tone="defer" className={className}>
      <TriangleAlert aria-hidden /> {label}
    </Badge>
  );
}

const OUTCOME_ICON: Record<Outcome, React.ElementType> = { awaiting: Hourglass, reviewed: ClipboardCheck, refer: Send, routine: CalendarClock };

/** Next step for a screening: awaiting specialist / specialist graded / refer / routine rescreen. */
export function OutcomeLabel({ outcome, className }: { outcome: Outcome; className?: string }) {
  const m = OUTCOME[outcome];
  const Icon = OUTCOME_ICON[outcome];
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-caption font-medium", className)} style={{ color: m.fg }}>
      <Icon className="size-3.5" aria-hidden /> {m.label}
    </span>
  );
}

/** 0–4 scale with the active grade marked by weight, a caret and colour. */
export function SeverityScale({ active, muted = false, className }: { active?: Severity; muted?: boolean; className?: string }) {
  return (
    <div className={cn("grid grid-cols-5 gap-1", className)} role="img" aria-label={active !== undefined ? `ICDR scale, grade ${active} of 4` : "ICDR scale"}>
      {([0, 1, 2, 3, 4] as Severity[]).map((g) => {
        const m = SEVERITY[g];
        const on = g === active;
        return (
          <div key={g} className="text-center">
            <div className={cn("h-1.5 rounded-full", !on && "opacity-25", muted && "grayscale")} style={{ background: m.color }} />
            <div className={cn("mt-1 text-[11px] leading-tight", on ? "font-semibold text-ink" : "text-subtle")}>
              {on && <span aria-hidden>▲ </span>}{g} {m.label.replace(" NPDR", "").replace("Proliferative DR", "PDR")}
            </div>
          </div>
        );
      })}
    </div>
  );
}
