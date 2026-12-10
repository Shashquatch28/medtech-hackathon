import { Badge } from "@/components/ui/badge";
import { SEVERITY, BAND } from "@/lib/clinical";
import type { Band, Severity } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Colour + number + word, always (colour-blind safe). */
export function SeverityBadge({ severity, className }: { severity: Severity; className?: string }) {
  const m = SEVERITY[severity];
  return (
    <Badge tone={m.tone} className={className}>
      <i className="size-1.5 rounded-full" style={{ background: m.color }} />
      {severity} · {m.label}
    </Badge>
  );
}

export function BandBadge({ band, className }: { band: Band; className?: string }) {
  const m = BAND[band];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold", className)} style={{ background: m.bg, color: m.fg }}>
      <i className="size-1.5 rounded-full" style={{ background: m.color }} /> {m.label} risk
    </span>
  );
}

export function SeverityScale({ active, muted = false, className }: { active?: Severity; muted?: boolean; className?: string }) {
  return (
    <div className={cn("grid grid-cols-5 gap-1", className)}>
      {([0, 1, 2, 3, 4] as Severity[]).map((g) => {
        const m = SEVERITY[g];
        const on = g === active;
        return (
          <div key={g} className="text-center">
            <div className={cn("h-2 rounded-full transition-all", on ? "" : "opacity-25", muted && "grayscale")} style={{ background: m.color }} />
            <div className={cn("mt-1 text-[10px] leading-tight", on ? "font-semibold text-ink" : "text-subtle")}>{g} {m.label.replace(" NPDR", "").replace("Proliferative DR", "PDR")}</div>
          </div>
        );
      })}
    </div>
  );
}
