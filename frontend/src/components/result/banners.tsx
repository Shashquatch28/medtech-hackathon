import { TriangleAlert, ShieldAlert, ShieldCheck, ArrowRight, UserRoundSearch } from "lucide-react";
import Link from "next/link";
import { DEFER_REASON, REFERRAL, SEVERITY, pct } from "@/lib/clinical";
import type { AnalyzeResponse } from "@/lib/types";

/** Feature 4. The most visually dominant element on the Result page (blueprint §6):
 *  full-width, amber, large type, and it demotes the grade below it to "provisional". */
export function DeferBanner({ r, reviewed }: { r: AnalyzeResponse; reviewed?: boolean }) {
  return (
    <section role="alert" aria-live="assertive" className="relative overflow-hidden rounded-xl border-2 border-sev-2 bg-[#FFF4D6] p-5 text-sev-2-fg shadow-lg sm:p-6">
      <div className="absolute inset-y-0 left-0 w-2 bg-sev-2" />
      <div className="flex flex-wrap items-start gap-4 pl-2">
        <div className="grid size-14 shrink-0 place-items-center rounded-full bg-sev-2 text-white shadow-card">
          <TriangleAlert className="size-8" strokeWidth={2.4} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-xs font-bold uppercase tracking-[0.14em]">Deferred · do not act on the AI grade</div>
          <h2 className="mt-1 text-2xl font-bold leading-tight tracking-tight sm:text-3xl">Low confidence — route to specialist</h2>
          <p className="mt-2 max-w-2xl text-[15px] leading-relaxed">
            {DEFER_REASON[r.uncertainty.reason] ?? r.uncertainty.reason ?? "The model abstained."} Model confidence is{" "}
            <b className="num">{pct(r.uncertainty.confidence)}</b>
            {r.uncertainty.reason === "low_model_confidence" ? ", below the safe threshold" : ""}. A specialist must grade this image before any referral decision.
          </p>
        </div>
        <div className="flex flex-col gap-2">
          {reviewed ? (
            <span className="inline-flex items-center gap-2 rounded-lg bg-white/70 px-4 py-2.5 text-sm font-semibold"><ShieldCheck className="size-4" /> Specialist reviewed</span>
          ) : (
            <Link href="/review" className="inline-flex h-12 items-center gap-2 rounded-lg bg-sev-2-fg px-5 text-sm font-bold text-white shadow-card hover:bg-ink">
              <UserRoundSearch className="size-4" /> Open review queue <ArrowRight className="size-4" />
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}

/** Feature 1 headline when not deferred: referable / not referable (primary output). */
export function DecisionBanner({ r }: { r: AnalyzeResponse }) {
  const sev = r.dr_grade.severity;
  const referable = r.dr_grade.referable;
  return (
    <section className="flex flex-wrap items-center gap-4 rounded-xl border p-5" style={{ background: referable ? "var(--color-sev-4-bg)" : "var(--color-sev-0-bg)", borderColor: referable ? "var(--color-sev-4)" : "var(--color-sev-0)", color: referable ? "var(--color-sev-4-fg)" : "var(--color-sev-0-fg)" }}>
      <div className="grid size-12 place-items-center rounded-full text-white" style={{ background: referable ? "var(--color-sev-4)" : "var(--color-sev-0)" }}>
        {referable ? <ShieldAlert className="size-7" /> : <ShieldCheck className="size-7" />}
      </div>
      <div className="flex-1">
        <div className="text-xs font-bold uppercase tracking-[0.14em]">{referable ? "Referable diabetic retinopathy" : "Not referable"}</div>
        <h2 className="text-2xl font-bold tracking-tight">{referable ? REFERRAL[sev].en : REFERRAL[sev].en}</h2>
        <p className="text-sm opacity-90">ICDR {sev} · {SEVERITY[sev].label} · model probability <span className="num font-semibold">{pct(r.dr_grade.probability)}</span> · confidence <span className="num font-semibold">{pct(r.uncertainty.confidence)}</span></p>
      </div>
    </section>
  );
}
