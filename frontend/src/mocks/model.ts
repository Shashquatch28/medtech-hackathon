/* ==========================================================================
   MOCK MODEL. Stand-in for the FastAPI service so the UI runs with no backend.
   Every number and formula here is a PLACEHOLDER, not a trained model.
   ========================================================================== */
import type { AnalyzeResponse, Biomarkers, Severity, ShapItem } from "@/lib/types";
import { bandOf } from "@/lib/clinical";

const sigmoid = (x: number) => 1 / (1 + Math.exp(-x));
const r2 = (x: number) => Math.round(x * 100) / 100;

/** Per-factor terms of a fake logistic biomarker model (log-odds). */
function terms(b: Biomarkers): Record<string, number> {
  const t: Record<string, number> = {};
  if (b.hba1c != null) t.hba1c = 0.45 * (b.hba1c - 7);
  if (b.diabetes_duration_years != null) t.diabetes_duration_years = 0.06 * (b.diabetes_duration_years - 8);
  if (b.systolic_bp != null) t.systolic_bp = 0.02 * (b.systolic_bp - 130);
  if (b.diastolic_bp != null) t.diastolic_bp = 0.01 * (b.diastolic_bp - 85);
  if (b.fasting_glucose != null) t.fasting_glucose = 0.004 * (b.fasting_glucose - 130);
  if (b.bmi != null) t.bmi = 0.08 * (b.bmi - 25);
  if (b.egfr != null) t.egfr = 0.012 * (90 - b.egfr);
  if (b.creatinine != null) t.creatinine = 0.5 * (b.creatinine - 1.0);
  if (b.total_cholesterol != null) t.total_cholesterol = 0.004 * (b.total_cholesterol - 190);
  if (b.triglycerides != null) t.triglycerides = 0.002 * (b.triglycerides - 150);
  if (b.smoker != null) t.smoker = b.smoker ? 0.4 : -0.05;
  if (b.on_insulin != null) t.on_insulin = b.on_insulin ? 0.3 : 0;
  return t;
}

const MODIFIABLE_OR_CLINICAL = new Set(["age", "sex"]);

export function hasBiomarkers(b: Biomarkers) {
  return Object.keys(terms(b)).length > 0;
}

export function biomarkerProb(b: Biomarkers): number | null {
  const t = terms(b);
  if (!Object.keys(t).length) return null;
  return r2(sigmoid(-0.9 + Object.values(t).reduce((a, c) => a + c, 0)));
}

/** Late-fusion stacker stand-in. */
export function fuse(imageProb: number, bioProb: number | null) {
  return r2(bioProb == null ? imageProb : 0.55 * imageProb + 0.45 * bioProb);
}

export function shapFor(b: Biomarkers): ShapItem[] {
  return Object.entries(terms(b))
    .filter(([f, v]) => !MODIFIABLE_OR_CLINICAL.has(f) && Math.abs(v) > 0.01)
    .map(([factor, v]) => ({ factor, contribution: r2(Math.abs(v) * 0.12), direction: v > 0 ? ("increases" as const) : ("decreases" as const) }))
    .sort((a, b) => b.contribution - a.contribution)
    .slice(0, 6);
}

export type Scenario = "referable" | "uncertain" | "clean" | "mild";

const SCENARIOS: Record<Scenario, { severity: Severity; probability: number; confidence: number; defer: boolean; reason: string; heatmap: string; lesions: { type: string; confidence: number }[] }> = {
  referable: {
    severity: 3, probability: 0.91, confidence: 0.88, defer: false, reason: "", heatmap: "/mocks/heatmap-scr_001.png",
    lesions: [
      { type: "microaneurysm", confidence: 0.86 },
      { type: "hemorrhage", confidence: 0.8 },
      { type: "hard_exudate", confidence: 0.74 },
      { type: "soft_exudate", confidence: 0.58 },
    ],
  },
  uncertain: {
    severity: 2, probability: 0.55, confidence: 0.41, defer: true, reason: "low_model_confidence", heatmap: "/mocks/heatmap-scr_002.png",
    lesions: [
      { type: "hemorrhage", confidence: 0.46 },
      { type: "neovascularization", confidence: 0.38 },
    ],
  },
  clean: { severity: 0, probability: 0.07, confidence: 0.93, defer: false, reason: "", heatmap: "/mocks/heatmap-scr_003.png", lesions: [] },
  mild: { severity: 1, probability: 0.22, confidence: 0.84, defer: false, reason: "", heatmap: "/mocks/heatmap-scr_003.png", lesions: [{ type: "microaneurysm", confidence: 0.71 }] },
};

/** Mock picks a scenario from the file name (sample picker); unknown uploads → referable. */
export function scenarioFor(fileName = ""): Scenario {
  const n = fileName.toLowerCase();
  if (n.includes("uncertain")) return "uncertain";
  if (n.includes("clean") || n.includes("normal")) return "clean";
  if (n.includes("mild")) return "mild";
  return "referable";
}

export function mockAnalyze(id: string, scenario: Scenario, b: Biomarkers, heatmap?: string, tweak?: Partial<{ probability: number; confidence: number; severity: Severity; reason: string }>): AnalyzeResponse {
  const s = { ...SCENARIOS[scenario], ...tweak };
  const bio = biomarkerProb(b);
  const fused = fuse(s.probability, bio);
  return {
    screening_id: id,
    dr_grade: { referable: s.severity >= 2, severity: s.severity, probability: s.probability },
    uncertainty: { confidence: s.confidence, defer: s.defer, reason: s.reason },
    heatmap: heatmap ?? s.heatmap,
    risk: { fused_score: fused, band: bandOf(fused), image_prob: s.probability, biomarker_prob: bio },
    explanations: { lesions: s.lesions, shap: shapFor(b) },
  };
}
