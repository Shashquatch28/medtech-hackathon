"use client";
import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { ArrowDown, ArrowUp, RotateCcw, Target, Info, Minus, SlidersHorizontal, Gauge } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, PanelTitle } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { RiskGauge } from "@/components/clinical/risk-gauge";
import { LockedField } from "@/components/result/panels";
import { BandBadge } from "@/components/clinical/severity";
import { api } from "@/lib/api";
import { useScreening } from "@/lib/store";
import type { WhatIfRequest, WhatIfResponse } from "@/lib/types";
import { cn } from "@/lib/utils";

type Mod = Required<WhatIfRequest["modified"]>;
/** Only modifiable factors (blueprint feature 6). Ranges are UI limits, not targets. */
const SLIDERS: { key: keyof Mod; label: string; unit: string; min: number; max: number; step: number; fallback: number; target: number }[] = [
  { key: "hba1c", label: "HbA1c", unit: "%", min: 5, max: 13, step: 0.1, fallback: 7.5, target: 7.0 },
  { key: "systolic_bp", label: "Systolic BP", unit: "mmHg", min: 100, max: 190, step: 1, fallback: 135, target: 130 },
  { key: "diastolic_bp", label: "Diastolic BP", unit: "mmHg", min: 60, max: 120, step: 1, fallback: 85, target: 80 },
  { key: "bmi", label: "Weight (BMI)", unit: "kg/m²", min: 17, max: 42, step: 0.1, fallback: 26, target: 24.9 },
];

export default function WhatIfPage() {
  const { id } = useParams<{ id: string }>();
  const rec = useScreening(id);
  const b = rec?.biomarkers ?? {};
  const baseline = useMemo<Mod>(() => Object.fromEntries(SLIDERS.map((s) => [s.key, (b[s.key] as number | undefined) ?? s.fallback])) as Mod, [rec?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const [vals, setVals] = useState<Mod>(baseline);
  // Last what-if answer (or failure), tagged with the slider values it was computed for.
  const [answer, setAnswer] = useState<{ key: string; res?: WhatIfResponse; error?: string } | null>(null);
  // The live service only adjusts readings that were measured: there is no baseline otherwise.
  const adjustable = (k: keyof Mod) => api.mode === "mock" || b[k] !== undefined;

  const changed = SLIDERS.filter((s) => vals[s.key] !== baseline[s.key]);
  const key = changed.map((s) => `${s.key}=${vals[s.key]}`).join("&");
  // Derived, not stored: back at baseline there is no what-if; while the next answer loads, the last one stays visible.
  const res = changed.length ? answer?.res ?? null : null;
  const loading = changed.length > 0 && answer?.key !== key;
  const error = changed.length && answer?.key === key ? answer.error : undefined;

  useEffect(() => {
    if (!rec || !changed.length) return;
    let live = true;
    const t = setTimeout(async () => {
      const modified = Object.fromEntries(changed.map((s) => [s.key, vals[s.key]]));
      try {
        const r = await api.whatIf({ screening_id: rec.id, modified });
        if (live) setAnswer({ key, res: r });
      } catch (e) {
        if (live) setAnswer({ key, error: e instanceof Error ? e.message : String(e) });
      }
    }, 300); // debounce (blueprint §6)
    return () => { live = false; clearTimeout(t); };
  }, [key, rec?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!rec) return null;
  const base = rec.result.risk;
  const noBio = base.biomarker_prob == null;
  const score = res?.new_fused_score ?? base.fused_score;
  const band = res?.band ?? base.band;
  const delta = res?.delta ?? 0;

  return (
    <div className="grid gap-5 xl:grid-cols-12 [&>*]:min-w-0">
      <Card className="xl:col-span-7">
        <PanelTitle icon={SlidersHorizontal} title="What if…" desc="Move a slider to see how the fused risk changes. Only factors the patient can change are adjustable.">
          <Button variant="secondary" size="sm" onClick={() => setVals(Object.fromEntries(SLIDERS.map((s) => [s.key, adjustable(s.key) ? s.target : baseline[s.key]])) as Mod)}><Target /> Typical targets</Button>
          <Button variant="ghost" size="sm" onClick={() => setVals(baseline)} disabled={!changed.length}><RotateCcw /> Reset</Button>
        </PanelTitle>
        <CardContent className="space-y-6">
          {noBio && (
            <p className="flex items-start gap-2 rounded-lg bg-surface-2 p-3 text-caption text-muted"><Info className="mt-0.5 size-4 shrink-0" aria-hidden /> This screening was image-only. The what-if needs biomarkers, so the risk won&apos;t move until HbA1c / BP / BMI are added to a new screening.</p>
          )}
          {SLIDERS.map((s) => {
            const v = vals[s.key];
            const b0 = baseline[s.key];
            const entered = b[s.key] !== undefined;
            const d = Math.round((v - b0) * 10) / 10;
            return (
              <div key={s.key}>
                <div className="mb-2 flex items-baseline justify-between gap-3">
                  <div className="text-label font-semibold text-ink">{s.label} {!entered && <span className="ml-1 text-caption font-normal text-subtle">{adjustable(s.key) ? "(not entered, starts at a typical value)" : "(not entered, so it cannot be adjusted)"}</span>}</div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-[22px] font-semibold tracking-tight text-ink">{v}</span><span className="text-caption text-subtle">{s.unit}</span>
                    {d !== 0 && <span className={cn("inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-caption font-semibold", d < 0 ? "bg-sev-0-bg text-sev-0-fg" : "bg-sev-4-bg text-sev-4-fg")}>{d < 0 ? <ArrowDown className="size-3" aria-hidden /> : <ArrowUp className="size-3" aria-hidden />}{d > 0 ? "+" : ""}{d}</span>}
                  </div>
                </div>
                <div className="relative">
                  <Slider value={[v]} min={s.min} max={s.max} step={s.step} onValueChange={([x]) => setVals((p) => ({ ...p, [s.key]: x }))} aria-label={s.label} disabled={!adjustable(s.key)} />
                  <span aria-hidden className="pointer-events-none absolute -bottom-3.5 h-2.5 w-px bg-ink/40" style={{ left: `${((b0 - s.min) / (s.max - s.min)) * 100}%` }} />
                </div>
                <div className="mt-3 flex justify-between text-caption text-subtle"><span>{s.min}</span><span>Baseline {b0}</span><span>{s.max}</span></div>
              </div>
            );
          })}
          <div className="grid gap-2 border-t border-line pt-4 sm:grid-cols-3">
            <LockedField label="Age" value={b.age != null ? `${b.age} yrs` : "—"} />
            <LockedField label="Sex" value={b.sex ?? "—"} />
            <LockedField label="Diabetes duration" value={b.diabetes_duration_years != null ? `${b.diabetes_duration_years} yrs` : "—"} />
          </div>
        </CardContent>
      </Card>

      <div className="space-y-5 xl:col-span-5">
        <Card className="xl:sticky xl:top-20">
          <PanelTitle icon={Gauge} title="Predicted fused risk" desc="Dashed needle = baseline">
            <span aria-live="polite" className={cn("text-caption text-subtle transition-opacity duration-150", loading ? "opacity-100" : "opacity-0")}>{loading ? "Updating…" : ""}</span>
          </PanelTitle>
          <CardContent>
            {error && <p role="alert" className="mb-3 rounded-lg bg-sev-4-bg p-3 text-body text-sev-4-fg">{error}</p>}
            <div className={cn("flex justify-center transition-opacity duration-150", loading && "opacity-60")}><RiskGauge score={score} band={band} baseline={changed.length ? base.fused_score : undefined} /></div>
            <div key={delta.toFixed(2)} aria-live="polite" className={cn("mx-auto mt-3 flex w-fit animate-fade-in items-center gap-2 rounded-full px-3.5 py-1 text-label font-semibold", delta < 0 ? "bg-sev-0-bg text-sev-0-fg" : delta > 0 ? "bg-sev-4-bg text-sev-4-fg" : "bg-surface-2 text-muted")}>
                {delta < 0 ? <ArrowDown className="size-4" aria-hidden /> : delta > 0 ? <ArrowUp className="size-4" aria-hidden /> : <Minus className="size-4" aria-hidden />}
                {delta === 0 ? "No change from baseline" : `${delta > 0 ? "+" : ""}${delta.toFixed(2)} vs baseline`}
            </div>
            <div className="mt-5 space-y-2 text-caption">
              <Row label="Baseline" score={base.fused_score} band={<BandBadge band={base.band} />} />
              <Row label="What-if" score={score} band={<BandBadge band={band} />} strong />
            </div>
            {delta < -0.05 && (
              <p className="mt-4 rounded-lg bg-teal-50 p-3 text-body text-teal-900">
                <b>Prevention nudge:</b> {changed.map((s) => `${s.label} ${baseline[s.key]} → ${vals[s.key]}`).join(", ")} would cut the predicted risk by <b>{Math.abs(Math.round(delta * 100))} points</b>.
              </p>
            )}
            <p className="mt-3 text-caption text-subtle">The retina image part of the score stays fixed; only the biomarker model is re-run.{api.mode === "mock" && " Placeholder model in mock mode."}</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Row({ label, score, band, strong }: { label: string; score: number; band: React.ReactNode; strong?: boolean }) {
  return (
    <div className="grid grid-cols-[64px_1fr_auto] items-center gap-3">
      <span className={cn("text-muted", strong && "font-semibold text-ink")}>{label}</span>
      <div className="h-2 overflow-hidden rounded-full bg-surface-2" aria-hidden>
        <div className="h-full rounded-full transition-[width] duration-200" style={{ width: `${score * 100}%`, background: score < 0.33 ? "var(--color-sev-0)" : score < 0.66 ? "var(--color-sev-2)" : "var(--color-sev-4)" }} />
      </div>
      <span className="flex items-center gap-2"><b className="text-label font-semibold text-ink">{score.toFixed(2)}</b>{band}</span>
    </div>
  );
}
