"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowRight, ImageOff, CheckCircle2, ClipboardCheck } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { HeatmapViewer } from "@/components/clinical/heatmap-viewer";
import { RiskGauge } from "@/components/clinical/risk-gauge";
import { DeferBanner, DecisionBanner } from "@/components/result/banners";
import { GradeCard, ShapList, LesionList, Meter } from "@/components/result/panels";
import { SeverityBadge } from "@/components/clinical/severity";
import { useScreening } from "@/lib/store";
import { BAND, FACTOR, factorValue, pct } from "@/lib/clinical";

export default function ResultPage() {
  const { id } = useParams<{ id: string }>();
  const rec = useScreening(id);
  if (!rec) return null;
  const r = rec.result;
  const defer = r.uncertainty.defer;
  const reviewed = rec.review?.status === "done";
  const imageOnly = r.risk.biomarker_prob == null;

  return (
    <div className="space-y-5">
      {defer ? <DeferBanner r={r} reviewed={reviewed} /> : <DecisionBanner r={r} />}

      {defer && reviewed && rec.review?.specialist_severity !== undefined && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-teal-600 bg-teal-50 p-4 text-sm">
          <ClipboardCheck className="size-5 text-teal-700" />
          <b>Specialist grade:</b> <SeverityBadge severity={rec.review.specialist_severity} />
          {rec.review.note && <span className="text-muted">“{rec.review.note}”</span>}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          <HeatmapViewer image={rec.image_url} heatmap={r.heatmap} />
          <div className="grid gap-5 md:grid-cols-2">
            <Card>
              <CardHeader><div><CardTitle>Why: top factors</CardTitle><CardDescription>SHAP on the biomarker model, ranked</CardDescription></div></CardHeader>
              <CardContent><ShapList items={r.explanations.shap} biomarkers={rec.biomarkers} /></CardContent>
            </Card>
            <Card>
              <CardHeader><div>
                <CardTitle>{r.mode ? "Where the model looked" : "Lesions found"}</CardTitle>
                <CardDescription>{r.mode ? "Heatmap peaks. Lesion types are not identified." : "Named callouts from the heatmap peaks"}</CardDescription>
              </div></CardHeader>
              <CardContent><LesionList lesions={r.explanations.lesions} /></CardContent>
            </Card>
          </div>
        </div>

        <div className="space-y-5 lg:col-span-5">
          <GradeCard r={r} provisional={defer} />

          <Card>
            <CardHeader>
              <div><CardTitle>Fused risk</CardTitle><CardDescription>Image + biomarkers, late fusion</CardDescription></div>
              {imageOnly && <span className="inline-flex items-center gap-1 rounded-full bg-sev-ug-bg px-2.5 py-0.5 text-xs font-semibold text-sev-ug-fg"><ImageOff className="size-3" /> Image-only</span>}
            </CardHeader>
            <CardContent>
              <div className="flex justify-center"><RiskGauge score={r.risk.fused_score} band={r.risk.band} /></div>
              <p className="mt-2 text-center text-sm text-muted">{BAND[r.risk.band].text}</p>
              <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                <Meter label="Image model" value={r.risk.image_prob} />
                {imageOnly ? (
                  <div className="text-muted"><div className="flex justify-between"><span>Any DR (health data)</span><b>—</b></div><div className="mt-1 text-[11px]">No biomarkers entered</div></div>
                ) : <Meter label="Any DR (health data)" value={r.risk.biomarker_prob!} />}
              </div>
              {!defer && r.dr_grade.severity <= 1 && (r.risk.biomarker_prob ?? 0) >= 0.5 && (
                <p className="mt-4 rounded-md bg-sev-2-bg p-3 text-xs text-sev-2-fg"><b>{r.dr_grade.severity === 0 ? "No DR seen on the retina" : "Only mild DR on the retina"}, but systemic risk is raised.</b> Consider an earlier rescreen and tighter HbA1c / BP control.</p>
              )}
              <Link href={`/result/${id}/risk`} className="mt-4 flex items-center justify-between rounded-md border border-line px-3 py-2.5 text-sm font-semibold text-teal-700 hover:bg-teal-50">
                What if HbA1c, BP or weight improve? <ArrowRight className="size-4" />
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><div><CardTitle>Inputs</CardTitle><CardDescription>What this result was based on</CardDescription></div></CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="flex items-center gap-2 rounded-md bg-sev-0-bg px-3 py-2 text-sev-0-fg"><CheckCircle2 className="size-4" /> Image gradable · quality <b className="num">{pct(rec.quality.quality_score)}</b></div>
              {Object.keys(rec.biomarkers).length ? (
                <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5">
                  {Object.keys(rec.biomarkers).map((k) => (
                    <div key={k} className="flex justify-between gap-2 border-b border-dashed border-line pb-1"><dt className="truncate text-muted">{FACTOR[k]?.label ?? k}</dt><dd className="font-semibold num">{factorValue(k, rec.biomarkers)}</dd></div>
                  ))}
                </dl>
              ) : <p className="text-muted">No biomarkers entered.</p>}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
