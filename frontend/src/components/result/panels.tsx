import { ArrowUp, ArrowDown, Info, Lock, ListOrdered } from "lucide-react";
import { Card, CardContent, PanelTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SeverityBadge, SeverityScale } from "@/components/clinical/severity";
import { lesionMeta, pct, shapSentence } from "@/lib/clinical";
import type { AnalyzeResponse, Biomarkers } from "@/lib/types";
import { cn } from "@/lib/utils";

export function GradeCard({ r, provisional }: { r: AnalyzeResponse; provisional?: boolean }) {
  const g = r.dr_grade;
  return (
    <Card className={cn("break-avoid", provisional && "border-dashed")}>
      <PanelTitle icon={ListOrdered} title="DR grade" desc={provisional ? "Provisional: model abstained, specialist grade required" : "Referable = ICDR ≥ 2"} tone={provisional ? "neutral" : "teal"}>
        {provisional ? <Badge tone="ug">Provisional</Badge> : <SeverityBadge severity={g.severity} />}
      </PanelTitle>
      <CardContent className={cn(provisional && "opacity-60 grayscale")}>
        <div className="mb-3 flex items-baseline gap-2">
          <span className="text-[40px] font-semibold leading-none tracking-tight text-ink">{g.severity}</span>
          <span className="text-body text-muted">/ 4 · {g.referable ? "referable" : "not referable"}</span>
        </div>
        <SeverityScale active={g.severity} muted={provisional} />
        <div className="mt-4 grid grid-cols-2 gap-4">
          <Meter label="Referable probability" value={g.probability} />
          <Meter label="Model confidence" value={r.uncertainty.confidence} warn={r.uncertainty.defer} />
        </div>
      </CardContent>
    </Card>
  );
}

export function Meter({ label, value, warn }: { label: string; value: number; warn?: boolean }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 text-caption text-muted">
        <span>{label}</span>
        <b className={cn("text-label font-semibold text-ink", warn && "text-defer-fg")}>{pct(value)}</b>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-3" role="meter" aria-label={label} aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100}>
        <div className={cn("h-full rounded-full", warn ? "bg-defer" : "bg-primary")} style={{ width: pct(value) }} />
      </div>
    </div>
  );
}

/** Feature 7: SHAP as a ranked ↑↓ list in plain language. */
export function ShapList({ items, biomarkers }: { items: AnalyzeResponse["explanations"]["shap"]; biomarkers: Biomarkers }) {
  if (!items.length)
    return (
      <div className="flex items-start gap-2.5 rounded-lg bg-surface-2 p-3 text-caption text-muted">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
        <span>No biomarkers were entered, so there are no factor explanations and the risk is image-only. Add HbA1c, BP or kidney values in the next screening to see them.</span>
      </div>
    );
  // The service sends signed values (negative lowers risk); direction carries the sign here.
  const max = Math.max(...items.map((i) => Math.abs(i.contribution)), 0.01);
  return (
    <ol className="space-y-3">
      {items.map((s, i) => {
        const up = s.direction === "increases";
        return (
          <li key={s.factor} className="grid grid-cols-[18px_1fr] items-start gap-2">
            <span className="pt-0.5 text-caption font-medium text-subtle">{i + 1}</span>
            <div>
              <div className="flex items-start gap-2 text-label">
                <span className={cn("mt-0.5 grid size-5 shrink-0 place-items-center rounded-full", up ? "bg-sev-4-bg text-sev-4-fg" : "bg-sev-0-bg text-sev-0-fg")} aria-hidden>
                  {up ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />}
                </span>
                <span className="font-medium text-ink">{shapSentence(s.factor, s.direction, biomarkers)}</span>
              </div>
              <div className="mt-1.5 flex items-center gap-2 pl-7">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2" aria-hidden>
                  <div className="h-full rounded-full" style={{ width: `${(Math.abs(s.contribution) / max) * 100}%`, background: up ? "var(--color-sev-4)" : "var(--color-sev-0)" }} />
                </div>
                <span className="w-12 text-right text-caption text-subtle">{up ? "+" : "−"}{Math.abs(s.contribution).toFixed(2)}</span>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function LesionList({ lesions }: { lesions: AnalyzeResponse["explanations"]["lesions"] }) {
  if (!lesions.length)
    return (
      <div className="flex items-start gap-2.5 rounded-lg bg-surface-2 p-3 text-caption text-muted">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
        <span>Nothing called out. The heatmap shows no strong focus.</span>
      </div>
    );
  return (
    <ul className="divide-y divide-line">
      {lesions.map((l, i) => {
        const m = lesionMeta(l.type);
        return (
          <li key={`${l.type}-${i}`} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
            <span className="size-3 shrink-0 rounded-full ring-2 ring-surface" style={{ background: m.color, boxShadow: `0 0 0 1px ${m.color}` }} aria-hidden />
            <div className="min-w-0 flex-1">
              <div className="text-label font-semibold text-ink">{m.label}</div>
              <div className="text-caption text-subtle">{m.plain}</div>
            </div>
            {l.type !== "attention_region" && <span className="text-label font-semibold text-ink" aria-label={`${pct(l.confidence)} confidence`}>{pct(l.confidence)}</span>}
          </li>
        );
      })}
    </ul>
  );
}

export function LockedField({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-line bg-surface-2 px-3 py-2 text-caption">
      <span className="flex items-center gap-1.5 text-muted"><Lock className="size-3.5" aria-hidden /> {label} <span className="sr-only">(locked)</span></span>
      <b className="font-semibold text-ink">{value}</b>
    </div>
  );
}

