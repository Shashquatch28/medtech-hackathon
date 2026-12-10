import { ArrowUp, ArrowDown, Info, Lock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { SeverityBadge, SeverityScale } from "@/components/clinical/severity";
import { lesionMeta, pct, shapSentence } from "@/lib/clinical";
import type { AnalyzeResponse, Biomarkers } from "@/lib/types";
import { cn } from "@/lib/utils";

export function GradeCard({ r, provisional }: { r: AnalyzeResponse; provisional?: boolean }) {
  const g = r.dr_grade;
  return (
    <Card className={cn(provisional && "border-dashed")}>
      <CardHeader>
        <div>
          <CardTitle>DR grade</CardTitle>
          <CardDescription>{provisional ? "Provisional: model abstained, specialist grade required" : "Referable = ICDR ≥ 2"}</CardDescription>
        </div>
        {provisional ? <span className="rounded-full bg-sev-ug-bg px-2.5 py-0.5 text-xs font-semibold text-sev-ug-fg">Provisional</span> : <SeverityBadge severity={g.severity} />}
      </CardHeader>
      <CardContent className={cn(provisional && "opacity-55 grayscale")}>
        <div className="mb-3 flex items-baseline gap-3">
          <span className="text-4xl font-semibold tracking-tight num">{g.severity}</span>
          <span className="text-sm text-muted">/ 4 · {g.referable ? "referable" : "not referable"}</span>
        </div>
        <SeverityScale active={g.severity} muted={provisional} />
        <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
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
      <div className="flex justify-between text-muted"><span>{label}</span><b className={cn("num text-ink", warn && "text-sev-2-fg")}>{pct(value)}</b></div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-line">
        <div className={cn("h-full rounded-full", warn ? "bg-sev-2" : "bg-teal-600")} style={{ width: pct(value) }} />
      </div>
    </div>
  );
}

/** Feature 7: SHAP as a ranked ↑↓ list in plain language. */
export function ShapList({ items, biomarkers, compact }: { items: AnalyzeResponse["explanations"]["shap"]; biomarkers: Biomarkers; compact?: boolean }) {
  if (!items.length)
    return <p className="flex items-center gap-2 rounded-md bg-surface-2 p-3 text-xs text-muted"><Info className="size-4" /> No biomarkers entered, so there are no factor explanations. Risk is image-only.</p>;
  // The service sends signed values (negative lowers risk); direction carries the sign here.
  const max = Math.max(...items.map((i) => Math.abs(i.contribution)), 0.01);
  return (
    <ol className="space-y-2.5">
      {items.map((s, i) => {
        const up = s.direction === "increases";
        return (
          <li key={s.factor} className="grid grid-cols-[20px_1fr] items-start gap-2">
            <span className="pt-0.5 text-xs font-semibold text-subtle num">{i + 1}</span>
            <div>
              <div className="flex items-center gap-1.5 text-[13px]">
                <span className={cn("grid size-5 shrink-0 place-items-center rounded-full", up ? "bg-sev-4-bg text-sev-4-fg" : "bg-sev-0-bg text-sev-0-fg")}>
                  {up ? <ArrowUp className="size-3" strokeWidth={3} /> : <ArrowDown className="size-3" strokeWidth={3} />}
                </span>
                <span className="font-medium">{shapSentence(s.factor, s.direction, biomarkers)}</span>
              </div>
              {!compact && (
                <div className="mt-1 flex items-center gap-2 pl-6.5">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2">
                    <div className="h-full rounded-full" style={{ width: `${(Math.abs(s.contribution) / max) * 100}%`, background: up ? "var(--color-sev-4)" : "var(--color-sev-0)" }} />
                  </div>
                  <span className="w-12 text-right text-[11px] text-subtle num">{up ? "+" : "−"}{Math.abs(s.contribution).toFixed(2)}</span>
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function LesionList({ lesions }: { lesions: AnalyzeResponse["explanations"]["lesions"] }) {
  if (!lesions.length)
    return <p className="rounded-md bg-surface-2 p-3 text-xs text-muted">Nothing called out. The heatmap shows no strong focus.</p>;
  return (
    <ul className="divide-y divide-line">
      {lesions.map((l, i) => {
        const m = lesionMeta(l.type);
        return (
          <li key={`${l.type}-${i}`} className="flex items-center gap-3 py-2.5">
            <span className="size-3 shrink-0 rounded-full ring-2 ring-white" style={{ background: m.color, boxShadow: `0 0 0 1px ${m.color}` }} />
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-semibold">{m.label}</div>
              <div className="text-xs text-subtle">{m.plain}</div>
            </div>
            {l.type !== "attention_region" && <span className="text-xs font-semibold num">{pct(l.confidence)}</span>}
          </li>
        );
      })}
    </ul>
  );
}

export function LockedField({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between rounded-md border border-line bg-surface-2 px-3 py-2 text-xs">
      <span className="flex items-center gap-1.5 text-muted"><Lock className="size-3.5" /> {label}</span>
      <b className="num">{value}</b>
    </div>
  );
}
