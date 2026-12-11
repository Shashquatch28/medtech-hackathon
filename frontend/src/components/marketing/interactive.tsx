"use client";
import * as React from "react";
import Image from "next/image";
import { ArrowDown, ArrowUp, Ban, Combine, Eye, Languages, ListChecks, Minus, ScanLine, ShieldQuestion, SlidersHorizontal, UserRoundCheck, type LucideIcon } from "lucide-react";
import { Slider } from "@/components/ui/slider";
import { Segmented } from "@/components/ui/segmented";
import { BandBadge, DeferBadge } from "@/components/clinical/severity";
import { biomarkerProb, fuse } from "@/mocks/model";
import { bandOf } from "@/lib/clinical";
import type { Biomarkers } from "@/lib/types";
import { cn } from "@/lib/utils";
import { SectionHeading } from "./section-heading";

/* ------------------------------------------------------------------ features */
export function Features() {
  return (
    <section id="features" aria-labelledby="features-title" className="py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-5">
        <SectionHeading id="features-title" overline="Features" title="More than a classifier." desc="A grade alone is not enough at the point of care. RetinaProof explains itself, folds in systemic risk, and knows when to step aside. The cards below are live, on placeholder data." />
        <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-6">
          <Feature className="lg:col-span-3" tag="F6" icon={SlidersHorizontal} title="What-if, live" desc="Move HbA1c and blood pressure and watch the fused risk respond. Only modifiable factors move."><WhatIf /></Feature>
          <Feature className="lg:col-span-3" tag="F3" icon={Combine} title="Biomarker fusion" desc="Late fusion catches risk the retina doesn't show yet."><Fusion /></Feature>
          <Feature className="lg:col-span-2" tag="F4" icon={ShieldQuestion} title="Defers when unsure" desc="Low confidence withholds the AI grade."><DeferMini /></Feature>
          <Feature className="lg:col-span-2" tag="F5" icon={ScanLine} title="Blocks bad photos" desc="Ungradable images never get a grade."><QualityMini /></Feature>
          <Feature className="lg:col-span-2" tag="F8" icon={Languages} title="Speaks the patient's language" desc="Summary and referral letter in three languages."><LanguageMini /></Feature>
        </div>
      </div>
    </section>
  );
}

function Feature({ className, tag, icon: Icon, title, desc, children }: { className?: string; tag: string; icon: LucideIcon; title: string; desc: string; children: React.ReactNode }) {
  return (
    <article className={cn("flex flex-col rounded-card border border-line bg-surface p-5 shadow-card", className)}>
      <div className="flex items-center gap-2">
        <span className="grid size-8 place-items-center rounded-lg bg-teal-50 text-teal-700" aria-hidden><Icon className="size-4" /></span>
        <span className="font-mono text-caption text-subtle">{tag}</span>
      </div>
      <h3 className="mt-3 text-section text-ink">{title}</h3>
      <p className="mt-1 text-body text-muted">{desc}</p>
      <div className="mt-5 flex flex-1 flex-col justify-end">{children}</div>
    </article>
  );
}

/** §5 example patient. Same placeholder model as the app's mock API. */
const BASE: Biomarkers = { age: 58, sex: "M", diabetes_duration_years: 12, hba1c: 8.4, fasting_glucose: 160, systolic_bp: 145, diastolic_bp: 90, total_cholesterol: 210, triglycerides: 180, creatinine: 1.1, egfr: 72, bmi: 28.5, smoker: false, on_insulin: true };

function WhatIf() {
  const [hb, setHb] = React.useState(8.4);
  const [sbp, setSbp] = React.useState(145);
  const base = fuse(0.91, biomarkerProb(BASE));
  const next = fuse(0.91, biomarkerProb({ ...BASE, hba1c: hb, systolic_bp: sbp }));
  const delta = Math.round((next - base) * 100) / 100;
  return (
    <div className="grid items-center gap-5 sm:grid-cols-[1fr_150px]">
      <div className="space-y-4">
        {[{ l: "HbA1c", u: "%", v: hb, set: setHb, min: 5.5, max: 11, step: 0.1 }, { l: "Systolic BP", u: "mmHg", v: sbp, set: setSbp, min: 105, max: 175, step: 1 }].map((s) => (
          <div key={s.l}>
            <div className="mb-1 flex items-baseline justify-between text-label"><span className="text-muted">{s.l}</span><span><b className="font-semibold text-ink">{s.v}</b> <span className="text-caption text-subtle">{s.u}</span></span></div>
            <Slider value={[s.v]} min={s.min} max={s.max} step={s.step} onValueChange={([x]) => s.set(x)} aria-label={s.l} />
          </div>
        ))}
      </div>
      <div className="rounded-xl border border-line bg-paper p-4 text-center" aria-live="polite">
        <div className="text-caption text-subtle">Fused risk</div>
        <div className="mt-0.5 text-metric text-ink">{next.toFixed(2)}</div>
        <BandBadge band={bandOf(next)} />
        <div className={cn("mt-2 inline-flex items-center gap-1 text-caption font-semibold", delta < 0 ? "text-sev-0-fg" : delta > 0 ? "text-sev-4-fg" : "text-subtle")}>
          {delta < 0 ? <ArrowDown className="size-3" aria-hidden /> : delta > 0 ? <ArrowUp className="size-3" aria-hidden /> : <Minus className="size-3" aria-hidden />}
          {delta === 0 ? "Baseline" : `${delta > 0 ? "+" : ""}${delta.toFixed(2)} vs baseline`}
        </div>
      </div>
    </div>
  );
}

function Fusion() {
  const rows = [{ l: "Retina image", v: 0.12, c: "var(--color-sev-0)", note: "No DR visible" }, { l: "Biomarkers", v: 0.86, c: "var(--color-sev-4)", note: "HbA1c 9.6 · BP 150/92" }, { l: "Fused", v: 0.52, c: "var(--color-sev-2)", note: "Moderate: rescreen sooner" }];
  return (
    <ul className="space-y-3">
      {rows.map((r, i) => (
        <li key={r.l} className={cn("grid grid-cols-[96px_1fr_40px] items-center gap-3", i === 2 && "border-t border-line pt-3")}>
          <span className={cn("text-label", i === 2 ? "font-semibold text-ink" : "text-muted")}>{r.l}</span>
          <div>
            <div className="h-2 overflow-hidden rounded-full bg-surface-2" aria-hidden><div className="h-full rounded-full" style={{ width: `${r.v * 100}%`, background: r.c }} /></div>
            <div className="mt-1 text-caption text-subtle">{r.note}</div>
          </div>
          <span className="text-right text-label font-semibold text-ink">{r.v.toFixed(2)}</span>
        </li>
      ))}
    </ul>
  );
}

function DeferMini() {
  return (
    <div className="space-y-3">
      <div className="rounded-xl border-2 border-defer-border bg-defer-bg p-3 text-defer-fg">
        <DeferBadge />
        <p className="mt-1.5 text-label font-bold">Low confidence: route to specialist</p>
      </div>
      <div className="text-caption text-muted">
        <div className="mb-1 flex justify-between"><span>Model confidence</span><b className="text-defer-fg">41%</b></div>
        <div className="relative h-2 rounded-full bg-surface-2" aria-hidden>
          <div className="h-full w-[41%] rounded-full bg-defer" />
          <span className="absolute -top-1 left-[60%] h-4 w-0.5 rounded bg-ink" />
        </div>
        <div className="mt-1 text-right">Threshold</div>
      </div>
    </div>
  );
}

function QualityMini() {
  return (
    <div className="flex items-center gap-4">
      <div className="relative size-20 shrink-0 overflow-hidden rounded-full bg-viewer">
        <Image src="/samples/sample-blurry-dark.jpg" alt="Blurry, dark fundus photo" fill sizes="80px" className="object-cover opacity-80" />
      </div>
      <ul className="space-y-1.5 text-caption">
        <li className="flex items-center gap-1.5 font-semibold text-sev-4-fg"><Ban className="size-3.5" aria-hidden /> Blocked: blur, too dark</li>
        <li className="text-muted">Tip: refocus on the optic disc, check the IR illumination, retake.</li>
      </ul>
    </div>
  );
}

const LANG = {
  en: "No signs were found that need an eye specialist right now. Rescreen in 12 months.",
  hi: "अभी आँखों के विशेषज्ञ को दिखाने की ज़रूरत वाले कोई लक्षण नहीं मिले। 12 महीने बाद फिर जाँच।",
  mr: "सध्या नेत्ररोग तज्ज्ञांकडे जाण्याची गरज असलेली लक्षणे आढळली नाहीत. 12 महिन्यांनी पुन्हा तपासणी.",
};

function LanguageMini() {
  const [l, setL] = React.useState<keyof typeof LANG>("hi");
  return (
    <div>
      <Segmented label="Report language" size="sm" value={l} onChange={setL} options={[{ value: "en", label: "English" }, { value: "hi", label: <span lang="hi">हिन्दी</span>, ariaLabel: "Hindi" }, { value: "mr", label: <span lang="mr">मराठी</span>, ariaLabel: "Marathi" }]} />
      <p lang={l} aria-live="polite" className="mt-3 min-h-[4.5rem] rounded-lg border border-line bg-paper p-3 text-body text-ink">{LANG[l]}</p>
    </div>
  );
}

/* ------------------------------------------------------------------ safety */
const PRINCIPLES: { icon: LucideIcon; title: string; body: string }[] = [
  { icon: Ban, title: "Refuses bad input", body: "The quality gate blocks blurry, dark or off-centre photos before any grade exists." },
  { icon: ShieldQuestion, title: "Refuses to guess", body: "Disagreeing MC-dropout passes trigger a defer. The AI grade is withheld, not just flagged." },
  { icon: UserRoundCheck, title: "A human has the last word", body: "Deferred cases land in a review queue. The specialist's grade replaces the AI's everywhere." },
  { icon: Eye, title: "Shows its work", body: "Every result carries a Grad-CAM overlay, named lesions and the factors behind the risk." },
];

/* Illustrative shape only (NOT measured): coverage falls and accuracy on the retained set rises with the threshold. */
const coverageAt = (t: number) => Math.max(0.05, Math.min(1, 1 - Math.pow((t - 0.3) / 0.7, 2.2)));
const accuracyAt = (cov: number) => 0.84 + 0.14 * Math.pow(1 - cov, 0.6);

export function Safety() {
  const [t, setT] = React.useState(0.6);
  const cov = coverageAt(t);
  const acc = accuracyAt(cov);
  const deferred = 1 - cov;
  const W = 420, H = 220, P = 34;
  const X = (d: number) => P + (d / 0.9) * (W - P * 1.5);
  const Y = (a: number) => H - P - ((a - 0.8) / 0.2) * (H - P * 1.6);
  const path = Array.from({ length: 60 }, (_, i) => { const d = (i / 59) * 0.9; return `${i ? "L" : "M"}${X(d).toFixed(1)} ${Y(accuracyAt(1 - d)).toFixed(1)}`; }).join(" ");
  const px = X(Math.min(0.9, deferred)), py = Y(acc);

  return (
    <section id="safety" aria-labelledby="safety-title" className="border-y border-line bg-surface py-20 sm:py-24">
      <div className="mx-auto grid max-w-6xl gap-12 px-5 lg:grid-cols-[1fr_1.05fr] lg:items-center">
        <div>
          <SectionHeading id="safety-title" overline="Safety by design" title={<>Built to say &ldquo;I don&apos;t know.&rdquo;</>} desc="A screening tool that is confidently wrong is worse than no tool. RetinaProof trades a little coverage for a lot of trust." />
          <ul className="mt-8 grid gap-3 sm:grid-cols-2">
            {PRINCIPLES.map((p) => (
              <li key={p.title} className="rounded-xl border border-line bg-paper p-4">
                <p.icon className="size-5 text-teal-700" aria-hidden />
                <h3 className="mt-2 text-label font-semibold text-ink">{p.title}</h3>
                <p className="mt-1 text-caption text-muted">{p.body}</p>
              </li>
            ))}
          </ul>
        </div>

        <figure className="rounded-card border border-line bg-surface p-5 shadow-lift sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <figcaption className="text-section text-ink">Accuracy vs. coverage</figcaption>
              <p className="text-caption text-subtle">Move the confidence threshold</p>
            </div>
            <span className="rounded-full border border-dashed border-line-strong px-2 py-0.5 text-caption text-subtle">Illustrative curve</span>
          </div>
          <svg viewBox={`0 0 ${W} ${H}`} className="mt-4 w-full" role="img" aria-label={`Illustrative: at threshold ${t.toFixed(2)}, ${Math.round(deferred * 100)}% of cases deferred and ${(acc * 100).toFixed(1)}% accuracy on auto-graded cases`}>
            {[0.8, 0.85, 0.9, 0.95, 1].map((a) => (
              <g key={a}><line x1={P} x2={W - P / 2} y1={Y(a)} y2={Y(a)} stroke="var(--color-line)" /><text x={P - 6} y={Y(a) + 3} textAnchor="end" fontSize="9" fill="var(--color-subtle)">{Math.round(a * 100)}%</text></g>
            ))}
            {[0, 0.3, 0.6, 0.9].map((d) => <text key={d} x={X(d)} y={H - P + 15} textAnchor="middle" fontSize="9" fill="var(--color-subtle)">{Math.round(d * 100)}%</text>)}
            <text x={(W + P) / 2} y={H - 3} textAnchor="middle" fontSize="9.5" fill="var(--color-muted)">share of cases deferred to a specialist</text>
            <path d={`${path} L${X(0.9)} ${H - P} L${X(0)} ${H - P} Z`} fill="var(--color-teal-50)" />
            <path d={path} fill="none" stroke="var(--color-teal-700)" strokeWidth="2" />
            <line x1={px} x2={px} y1={py} y2={H - P} stroke="var(--color-ink)" strokeDasharray="3 3" strokeOpacity="0.5" />
            <circle cx={px} cy={py} r="5" fill="var(--color-ink)" stroke="#fff" strokeWidth="2" />
          </svg>
          <div className="mt-4">
            <div className="mb-1.5 flex justify-between text-label"><span className="text-muted">Confidence threshold</span><b className="font-semibold text-ink">{t.toFixed(2)}</b></div>
            <Slider value={[t]} min={0.3} max={0.95} step={0.01} onValueChange={([v]) => setT(v)} aria-label="Confidence threshold" />
          </div>
          <dl className="mt-5 grid grid-cols-3 gap-2 text-center" aria-live="polite">
            {[["Auto-graded", `${Math.round(cov * 100)}%`], ["Accuracy on those", `${(acc * 100).toFixed(1)}%`], ["Reviews per 1,000", `${Math.round(deferred * 1000)}`]].map(([k, v]) => (
              <div key={k} className="rounded-lg border border-line bg-paper px-2 py-2.5">
                <dd className="text-section text-ink">{v}</dd>
                <dt className="text-caption text-subtle">{k}</dt>
              </div>
            ))}
          </dl>
          <p className="mt-3 flex items-start gap-1.5 text-caption text-subtle"><ListChecks className="mt-0.5 size-3.5 shrink-0" aria-hidden /> Shape only. The real curve and operating threshold come from the APTOS hold-out and the external Messidor-2 test.</p>
        </figure>
      </div>
    </section>
  );
}
