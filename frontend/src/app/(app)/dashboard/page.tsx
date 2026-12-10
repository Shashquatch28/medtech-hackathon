"use client";
import Link from "next/link";
import { ScanEye, TriangleAlert, ShieldAlert, Activity, ImageOff, ArrowRight, RotateCcw, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/shell/page-header";
import { SeverityBadge, BandBadge } from "@/components/clinical/severity";
import { api } from "@/lib/api";
import { useScreenings, screeningStore } from "@/lib/store";
import { fmtDateTime, pct } from "@/lib/clinical";
import { cn } from "@/lib/utils";

export default function Dashboard() {
  const all = useScreenings();
  const deferred = all.filter((s) => s.result.uncertainty.defer && s.review?.status !== "done");
  const referable = all.filter((s) => s.result.dr_grade.referable && !s.result.uncertainty.defer);
  const high = all.filter((s) => s.result.risk.band === "high");
  const imageOnly = all.filter((s) => s.result.risk.biomarker_prob == null);

  return (
    <>
      <PageHeader eyebrow="Dashboard" title="Screenings" desc="Every screening, newest first. Deferred cases wait for a specialist in the review queue.">
        {api.mode === "mock" && <Button variant="ghost" size="sm" onClick={() => screeningStore.reset()} title="Restore the placeholder demo data"><RotateCcw /> Reset demo</Button>}
        <Button asChild size="lg"><Link href="/screen"><ScanEye /> New screening</Link></Button>
      </PageHeader>

      {deferred.length > 0 && (
        <Link href="/review" className="group mb-5 flex items-center gap-4 rounded-xl border-2 border-sev-2 bg-[#FFF4D6] p-4 text-sev-2-fg transition-shadow hover:shadow-card">
          <span className="grid size-11 place-items-center rounded-full bg-sev-2 text-white"><TriangleAlert className="size-6" /></span>
          <div className="flex-1">
            <div className="text-lg font-bold"><span className="num">{deferred.length}</span> deferred {deferred.length === 1 ? "case needs" : "cases need"} a specialist</div>
            <div className="text-sm">The model was not confident enough to grade these. No referral decision until a human grades them.</div>
          </div>
          <span className="inline-flex items-center gap-1 text-sm font-bold">Review queue <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" /></span>
        </Link>
      )}

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi icon={ScanEye} label="Screenings" value={all.length} />
        <Kpi icon={ShieldAlert} label="Referable DR" value={referable.length} tone="var(--color-sev-4)" />
        <Kpi icon={Activity} label="High fused risk" value={high.length} tone="var(--color-sev-3)" />
        <Kpi icon={ImageOff} label="Image-only (no biomarkers)" value={imageOnly.length} tone="var(--color-subtle)" />
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left num">
            <thead className="bg-surface-2/60 text-xs text-subtle">
              <tr>
                {["Screening", "Patient", "Time", "AI result", "Confidence", "Fused risk", "Status", ""].map((h) => <th key={h} className="px-4 py-2.5 font-medium">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {all.map((s) => {
                const r = s.result;
                const d = r.uncertainty.defer;
                return (
                  <tr key={s.id} className={cn("group border-t border-line transition-colors hover:bg-teal-50/60", d && s.review?.status !== "done" && "bg-[#FFF9EA]")}>
                    <td className="px-4 py-3 font-mono text-xs" style={{ boxShadow: `inset 3px 0 0 ${d ? "var(--color-sev-2)" : r.dr_grade.referable ? "var(--color-sev-4)" : "var(--color-sev-0)"}` }}>
                      <Link href={`/result/${s.id}`} className="font-semibold text-teal-700 hover:underline">{s.id}</Link>
                    </td>
                    <td className="px-4 py-3">{s.patient_ref}</td>
                    <td className="px-4 py-3 text-xs text-muted">{fmtDateTime(s.created_at)}</td>
                    <td className="px-4 py-3">
                      {d ? <span className="inline-flex items-center gap-1 rounded-full bg-sev-2 px-2.5 py-0.5 text-xs font-bold text-white"><TriangleAlert className="size-3" /> Deferred</span> : <SeverityBadge severity={r.dr_grade.severity} />}
                    </td>
                    <td className={cn("px-4 py-3 text-xs", d && "font-bold text-sev-2-fg")}>{pct(r.uncertainty.confidence)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2"><BandBadge band={r.risk.band} />{r.risk.biomarker_prob == null && <span className="text-[10px] font-semibold uppercase text-subtle">image-only</span>}</div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {d ? (s.review?.status === "done" ? <span className="font-semibold text-success">Specialist graded</span> : <span className="font-semibold text-sev-2-fg">Awaiting specialist</span>) : r.dr_grade.referable ? <span className="font-semibold text-sev-4-fg">Refer</span> : <span className="text-muted">Routine rescreen</span>}
                    </td>
                    <td className="px-2 py-3"><Link href={`/result/${s.id}`} aria-label={`Open ${s.id}`}><ChevronRight className="size-4 text-subtle group-hover:text-ink" /></Link></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}

function Kpi({ icon: Icon, label, value, tone }: { icon: React.ElementType; label: string; value: number; tone?: string }) {
  return (
    <Card className="p-4">
      <div className="flex items-center gap-2 text-xs text-muted"><Icon className="size-4" style={{ color: tone ?? "var(--color-teal-600)" }} /> {label}</div>
      <div className="mt-2 text-3xl font-semibold tracking-tight num">{value}</div>
    </Card>
  );
}
