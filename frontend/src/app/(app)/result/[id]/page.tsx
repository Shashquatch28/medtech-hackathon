"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowRight, ImageOff, CheckCircle2, ClipboardCheck, Combine, ListChecks, Microscope, ScanEye } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, PanelTitle } from "@/components/ui/card";
import { HeatmapViewer } from "@/components/clinical/heatmap-viewer";
import { RiskGauge } from "@/components/clinical/risk-gauge";
import { SeverityBadge } from "@/components/clinical/severity";
import { DeferBanner, DecisionBanner } from "@/components/result/banners";
import { GradeCard, ShapList, LesionList, Meter } from "@/components/result/panels";
import { DrRajCard } from "@/components/explainer/dr-raj";
import { useScreening } from "@/lib/store";
import { BAND, FACTOR, factorValue, pct } from "@/lib/clinical";

export default function ResultPage() {
  const { id } = useParams<{ id: string }>();
  const rec = useScreening(id);
  if (!rec) return null; // layout renders skeleton / not-found
  const r = rec.result;
  const defer = r.uncertainty.defer;
  const reviewed = rec.review?.status === "done";
  const imageOnly = r.risk.biomarker_prob == null;

  return (
    <div className="space-y-5">
      {defer ? <DeferBanner r={r} reviewed={reviewed} /> : <DecisionBanner r={r} />}

      {defer && reviewed && rec.review?.specialist_severity !== undefined && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-body text-teal-900">
          <ClipboardCheck className="size-5 text-teal-700" aria-hidden />
          <b className="font-semibold">Specialist grade:</b> <SeverityBadge severity={rec.review.specialist_severity} />
          {rec.review.note && <span className="text-muted">&ldquo;{rec.review.note}&rdquo;</span>}
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-12 [&>*]:min-w-0">
        <div className="space-y-5 xl:col-span-7">
          <HeatmapViewer image={rec.image_url} heatmap={r.heatmap} markPeaks={r.explanations.lesions.length > 0} />
          <div className="grid gap-5 md:grid-cols-2">
            <Card>
              <PanelTitle icon={ListChecks} title="Why: top factors" desc="SHAP on the biomarker model, ranked" />
              <CardContent><ShapList items={r.explanations.shap} biomarkers={rec.biomarkers} /></CardContent>
            </Card>
            <Card>
              <PanelTitle icon={Microscope} title={r.mode ? "Where the model looked" : "Lesions found"} desc={r.mode ? "Heatmap peaks. Lesion types are not identified." : "Named callouts from the heatmap peaks"} />
              <CardContent><LesionList lesions={r.explanations.lesions} /></CardContent>
            </Card>
          </div>
        </div>

        <div className="space-y-5 xl:col-span-5">
          <GradeCard r={r} provisional={defer} />

          <Card>
            <PanelTitle icon={Combine} title="Fused risk" desc="Image + biomarkers, late fusion">
              {imageOnly && <Badge tone="ug"><ImageOff aria-hidden /> Image-only</Badge>}
            </PanelTitle>
            <CardContent>
              <div className="flex justify-center"><RiskGauge score={r.risk.fused_score} band={r.risk.band} /></div>
              <p className="mt-2 text-center text-body text-muted">{BAND[r.risk.band].text}</p>
              <div className="mt-4 grid grid-cols-2 gap-4">
                <Meter label="Image model" value={r.risk.image_prob} />
                {imageOnly ? (
                  <div className="text-caption text-muted"><div className="flex justify-between"><span>Any DR (health data)</span><b className="text-ink">—</b></div><div className="mt-1">No biomarkers entered</div></div>
                ) : <Meter label="Any DR (health data)" value={r.risk.biomarker_prob!} />}
              </div>
              {!defer && r.dr_grade.severity <= 1 && (r.risk.biomarker_prob ?? 0) >= 0.5 && (
                <p className="mt-4 rounded-lg bg-sev-2-bg p-3 text-caption text-sev-2-fg"><b>{r.dr_grade.severity === 0 ? "No DR seen on the retina" : "Only mild DR on the retina"}, but systemic risk is raised.</b> Consider an earlier rescreen and tighter HbA1c / BP control.</p>
              )}
              <Link href={`/result/${id}/risk`} className="group mt-4 flex items-center justify-between rounded-lg border border-line px-3 py-2.5 text-label font-medium text-teal-800 transition-colors hover:border-teal-200 hover:bg-teal-50 active:bg-teal-100">
                What if HbA1c, BP or weight improve? <ArrowRight className="size-4 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden />
              </Link>
            </CardContent>
          </Card>

          <DrRajCard rec={rec} />

          <Card>
            <PanelTitle icon={ScanEye} title="Inputs" desc="What this result was based on" tone="neutral" />
            <CardContent className="space-y-3">
              <div className="flex items-center gap-2 rounded-lg bg-sev-0-bg px-3 py-2 text-caption text-sev-0-fg"><CheckCircle2 className="size-4" aria-hidden /> Image gradable · quality <b>{pct(rec.quality.quality_score)}</b></div>
              {Object.keys(rec.biomarkers).length ? (
                <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-caption">
                  {Object.keys(rec.biomarkers).map((k) => (
                    <div key={k} className="flex justify-between gap-2 border-b border-dashed border-line pb-1"><dt className="truncate text-muted">{FACTOR[k]?.label ?? k}</dt><dd className="font-semibold text-ink">{factorValue(k, rec.biomarkers)}</dd></div>
                  ))}
                </dl>
              ) : <p className="text-caption text-muted">No biomarkers entered.</p>}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
