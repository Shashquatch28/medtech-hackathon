import { FactorBars } from "../components/FactorBars";
import { FundusViewer } from "../components/FundusViewer";
import { RiskMeter } from "../components/RiskMeter";
import { percent, SEVERITY } from "../labels";
import { useScreening } from "./ResultLayout";

export function Result() {
  const { image, biomarkers, result } = useScreening();
  const { dr_grade, uncertainty, risk, explanations } = result;
  const deferred = uncertainty.defer;
  const regions = explanations.lesions.length;

  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
      <div className="lg:sticky lg:top-4">
        <FundusViewer image={image} heatmap={result.heatmap} />
      </div>

      <div className="space-y-5">
        <section className={`panel ${deferred ? "border-dashed text-muted" : ""}`}>
          {deferred && <p className="font-bold">Tentative reading, for the specialist only</p>}
          <p
            className={
              deferred
                ? "text-xl font-bold"
                : `text-3xl leading-tight font-bold ${dr_grade.referable ? "text-high" : "text-low"}`
            }
          >
            {dr_grade.referable ? "Refer to an eye specialist" : "No referral needed now"}
          </p>
          <p className="mt-1 text-lg">
            {SEVERITY[dr_grade.severity]} (grade {dr_grade.severity} of 4)
          </p>
          <dl className="mt-4 grid grid-cols-2 gap-3">
            <div>
              <dt className="text-muted">Chance of referable disease</dt>
              <dd className="text-xl font-bold">{percent(dr_grade.probability)}</dd>
              <dd className="text-sm text-muted">referred from {percent(dr_grade.threshold)}</dd>
            </div>
            <div>
              <dt className="text-muted">Model confidence</dt>
              <dd className="text-xl font-bold">{percent(uncertainty.confidence)}</dd>
            </div>
          </dl>
        </section>

        {!deferred && (
          <section className="panel space-y-3">
            <h2>Combined risk</h2>
            <RiskMeter score={risk.fused_score} band={risk.band} />
            <p>
              Photo alone: <strong>{percent(risk.image_prob)}</strong>.{" "}
              {risk.biomarker_prob === null ? (
                "No health readings were entered, so the score uses the photo only."
              ) : (
                <>
                  Health readings alone: <strong>{percent(risk.biomarker_prob)}</strong>.
                </>
              )}
            </p>
            {risk.biomarker_model === "placeholder" && (
              <p className="font-bold">
                The health-readings model is an untrained placeholder. Its numbers are illustrative only.
              </p>
            )}
            {!risk.image_only && !risk.fusion_fitted && (
              <p className="text-sm text-muted">
                The weighting between photo and readings is a preset, not yet fitted on patient data.
              </p>
            )}
          </section>
        )}

        <section className="panel space-y-3">
          <h2>Why this result</h2>
          <p>
            {regions === 0
              ? "No single area of the photo stood out to the model."
              : `The model concentrated on ${regions} ${regions === 1 ? "area" : "areas"} of the photo, shown in the overlay.`}
          </p>
          {explanations.shap.length > 0 && !deferred && (
            <FactorBars factors={explanations.shap} values={biomarkers} />
          )}
        </section>
      </div>
    </div>
  );
}
