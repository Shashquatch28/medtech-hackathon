import Link from "next/link";
import { TriangleAlert, ShieldAlert, ShieldCheck, ArrowRight, ClipboardCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DEFER_REASON, REFERRAL, SEVERITY, pct } from "@/lib/clinical";
import type { AnalyzeResponse } from "@/lib/types";

/** Feature 4. The most visually dominant element on the Result page (blueprint §6):
 *  full width, amber, 2px border, largest type on the page, and it demotes the grade
 *  below it to "provisional". Nothing else on the page uses this weight. */
export function DeferBanner({ r, reviewed }: { r: AnalyzeResponse; reviewed?: boolean }) {
  return (
    <section role="alert" aria-labelledby="defer-title" className="break-avoid relative overflow-hidden rounded-xl border-2 border-defer-border bg-defer-bg p-5 text-defer-fg shadow-defer sm:p-6">
      <span aria-hidden className="absolute inset-y-0 left-0 w-1.5 bg-defer" />
      <div className="flex flex-wrap items-start gap-4 pl-1.5">
        <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-defer text-white" aria-hidden>
          <TriangleAlert className="size-6" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-overline uppercase">Deferred · do not act on the AI grade</p>
          <h2 id="defer-title" className="mt-1 text-[26px] font-bold leading-tight tracking-[-0.015em] sm:text-[30px]">Low confidence: route to specialist</h2>
          <p className="mt-2 max-w-2xl text-[15px] leading-relaxed">
            {DEFER_REASON[r.uncertainty.reason] ?? (r.uncertainty.reason || "The model abstained.")} Model confidence is{" "}
            <b>{pct(r.uncertainty.confidence)}</b>
            {r.uncertainty.reason === "low_model_confidence" ? ", below the safe threshold" : ""}. A specialist must grade this image before any referral decision.
          </p>
        </div>
        <div className="no-print flex w-full flex-col gap-2 sm:w-auto">
          {reviewed ? (
            <span className="inline-flex h-11 items-center gap-2 rounded-lg border border-defer-border/50 bg-surface/70 px-4 text-label font-semibold"><ClipboardCheck className="size-4" aria-hidden /> Specialist reviewed</span>
          ) : (
            <Button asChild variant="defer" size="lg">
              <Link href="/review">Open review queue <ArrowRight /></Link>
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}

/** Feature 1 headline when not deferred: referable / not referable (primary output).
 *  Deliberately quieter than the defer banner: white surface, coloured rail. */
export function DecisionBanner({ r }: { r: AnalyzeResponse }) {
  const sev = r.dr_grade.severity;
  const referable = r.dr_grade.referable;
  const c = referable ? { rail: "var(--color-sev-4)", bg: "var(--color-sev-4-bg)", fg: "var(--color-sev-4-fg)" } : { rail: "var(--color-sev-0)", bg: "var(--color-sev-0-bg)", fg: "var(--color-sev-0-fg)" };
  const Icon = referable ? ShieldAlert : ShieldCheck;
  return (
    <section aria-labelledby="decision-title" className="break-avoid relative flex flex-wrap items-center gap-4 overflow-hidden rounded-xl border border-line bg-surface p-5 shadow-card">
      <span aria-hidden className="absolute inset-y-0 left-0 w-1" style={{ background: c.rail }} />
      <span className="grid size-10 shrink-0 place-items-center rounded-lg" style={{ background: c.bg, color: c.fg }} aria-hidden>
        <Icon className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-overline uppercase" style={{ color: c.fg }}>{referable ? "Referable diabetic retinopathy" : "Not referable"}</p>
        <h2 id="decision-title" className="text-title text-ink">{REFERRAL[sev].en}</h2>
        <p className="mt-0.5 text-body text-muted">
          ICDR {sev} · {SEVERITY[sev].label} · model probability <b className="font-semibold text-ink">{pct(r.dr_grade.probability)}</b> · confidence <b className="font-semibold text-ink">{pct(r.uncertainty.confidence)}</b>
        </p>
      </div>
    </section>
  );
}
