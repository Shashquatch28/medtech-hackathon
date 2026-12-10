import { useEffect, useState } from "react";
import { api } from "../api";
import { ErrorNote } from "../components/common";
import { RiskMeter } from "../components/RiskMeter";
import { FIELDS, showValue } from "../labels";
import type { Biomarkers, WhatIfResponse } from "../types";
import { useScreening } from "./ResultLayout";

const SLIDERS = [
  { name: "hba1c", min: 5, max: 14, step: 0.1 },
  { name: "systolic_bp", min: 90, max: 200, step: 1 },
  { name: "diastolic_bp", min: 55, max: 120, step: 1 },
  { name: "bmi", min: 17, max: 45, step: 0.5 },
] as const;
const LOCKED = ["age", "sex", "diabetes_duration_years"] as const;

export function WhatIf() {
  const { biomarkers, result } = useScreening();
  const [changes, setChanges] = useState<Biomarkers>({});
  const [answer, setAnswer] = useState<WhatIfResponse>();
  const [error, setError] = useState<string>();
  const sliders = SLIDERS.filter((s) => biomarkers[s.name] !== undefined);

  useEffect(() => {
    let current = true;
    setError(undefined);
    if (Object.keys(changes).length === 0) {
      setAnswer(undefined);
      return;
    }
    const timer = setTimeout(() => {
      api.whatIf(result.screening_id, changes).then(
        (r) => current && setAnswer(r),
        (e: Error) => current && setError(e.message),
      );
    }, 250);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [changes, result.screening_id]);

  if (result.uncertainty.defer)
    return <p className="panel">Risk projections are off until a specialist has graded this photo.</p>;
  if (sliders.length === 0)
    return (
      <p className="panel">
        There is nothing to adjust. Record HbA1c, blood pressure or BMI in a new screening to use this page.
      </p>
    );

  const score = answer?.new_fused_score ?? result.risk.fused_score;
  const delta = Math.round((answer?.delta ?? 0) * 100);

  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
      <section className="panel space-y-5">
        <h2>Try different readings</h2>
        {sliders.map((s) => {
          const measured = biomarkers[s.name]!;
          const value = changes[s.name] ?? measured;
          return (
            <label key={s.name} className="block">
              <span className="flex justify-between gap-3">
                <strong>{FIELDS[s.name].label}</strong>
                <span>
                  {showValue(s.name, value)}
                  {value !== measured && <span className="text-muted"> (measured {measured})</span>}
                </span>
              </span>
              <input
                type="range"
                min={Math.min(s.min, measured)}
                max={Math.max(s.max, measured)}
                step={s.step}
                value={value}
                onChange={(e) => setChanges({ ...changes, [s.name]: Number(e.target.value) })}
                className="w-full accent-action"
              />
            </label>
          );
        })}
        <button type="button" className="btn-quiet" onClick={() => setChanges({})}>
          Reset to measured values
        </button>
        <div className="border-t border-line pt-3 text-muted">
          <p className="mb-1">These cannot be changed:</p>
          <dl>
            {LOCKED.filter((n) => biomarkers[n] !== undefined).map((n) => (
              <div key={n} className="flex justify-between">
                <dt>{FIELDS[n].label}</dt>
                <dd>{showValue(n, biomarkers[n])}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="panel space-y-3 lg:sticky lg:top-4">
        <h2>Projected combined risk</h2>
        <RiskMeter score={score} band={answer?.band ?? result.risk.band} baseline={result.risk.fused_score} />
        <p aria-live="polite" className="text-lg font-bold">
          {delta === 0
            ? "Same as measured."
            : `${Math.abs(delta)} points ${delta < 0 ? "lower" : "higher"} than measured.`}
        </p>
        {error && <ErrorNote>{error}</ErrorNote>}
        <p className="text-muted">
          This projects the model's score, not a promise about the eye. Damage already present does not reverse
          because the score drops.
        </p>
        {result.risk.biomarker_model === "placeholder" && (
          <p className="font-bold">Placeholder model: illustrative numbers only.</p>
        )}
      </section>
    </div>
  );
}
