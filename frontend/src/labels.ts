import type { Biomarkers } from "./types";

export const SEVERITY = [
  "No retinopathy",
  "Mild retinopathy",
  "Moderate retinopathy",
  "Severe retinopathy",
  "Proliferative retinopathy",
];

export interface Field {
  name: keyof Biomarkers;
  label: string;
  unit?: string;
  kind: "number" | "sex" | "yesno";
  min?: number;
  max?: number;
  step?: number;
}

// Ranges match the server's validation.
export const FIELD_GROUPS: { title: string; fields: Field[] }[] = [
  {
    title: "Patient",
    fields: [
      { name: "age", label: "Age", unit: "years", kind: "number", min: 0, max: 120, step: 1 },
      { name: "sex", label: "Sex", kind: "sex" },
      { name: "diabetes_duration_years", label: "Diabetes duration", unit: "years", kind: "number", min: 0, max: 90, step: 1 },
      { name: "on_insulin", label: "On insulin", kind: "yesno" },
      { name: "smoker", label: "Smoker", kind: "yesno" },
    ],
  },
  {
    title: "Blood sugar and pressure",
    fields: [
      { name: "hba1c", label: "HbA1c", unit: "%", kind: "number", min: 3, max: 20, step: 0.1 },
      { name: "fasting_glucose", label: "Fasting glucose", unit: "mg/dL", kind: "number", min: 30, max: 700, step: 1 },
      { name: "systolic_bp", label: "Systolic BP", unit: "mmHg", kind: "number", min: 60, max: 260, step: 1 },
      { name: "diastolic_bp", label: "Diastolic BP", unit: "mmHg", kind: "number", min: 30, max: 160, step: 1 },
    ],
  },
  {
    title: "Lipids, kidneys and weight",
    fields: [
      { name: "total_cholesterol", label: "Total cholesterol", unit: "mg/dL", kind: "number", min: 50, max: 600, step: 1 },
      { name: "triglycerides", label: "Triglycerides", unit: "mg/dL", kind: "number", min: 20, max: 2000, step: 1 },
      { name: "creatinine", label: "Creatinine", unit: "mg/dL", kind: "number", min: 0.1, max: 20, step: 0.1 },
      { name: "egfr", label: "eGFR", unit: "mL/min/1.73m²", kind: "number", min: 1, max: 200, step: 1 },
      { name: "bmi", label: "BMI", unit: "kg/m²", kind: "number", min: 10, max: 80, step: 0.1 },
    ],
  },
];

export const FIELDS = Object.fromEntries(
  FIELD_GROUPS.flatMap((g) => g.fields).map((f) => [f.name, f]),
) as Record<keyof Biomarkers, Field>;

export function showValue(name: keyof Biomarkers, value: Biomarkers[keyof Biomarkers]): string {
  if (value === undefined) return "not recorded";
  if (typeof value === "boolean") return value ? "yes" : "no";
  if (name === "sex") return value === "M" ? "male" : "female";
  const unit = FIELDS[name]?.unit;
  return unit ? `${value}${unit === "%" ? "" : " "}${unit}` : String(value);
}

export const QUALITY_ISSUES: Record<string, string> = {
  blur: "The photo is out of focus. Hold the camera steady and refocus.",
  low_illumination: "The photo is too dark. Increase the flash or dim the room so the pupil widens.",
  overexposed: "The photo is washed out. Lower the flash.",
  incomplete_field: "Part of the retina is cut off. Re-centre on the eye.",
  small_field_of_view: "The retina fills too little of the frame. Move closer.",
  not_fundus_like: "This does not look like a retina photo. Check you chose the right file.",
  no_retina_detected: "No retina was found in this photo.",
  low_resolution: "The photo is too small. Use the camera's full resolution.",
};

export const DEFER_REASONS: Record<string, string> = {
  low_model_confidence: "The model is not confident enough about this photo.",
  head_disagreement: "The model's referral call and its severity grade contradict each other.",
};

export const percent = (p: number) => `${Math.round(p * 100)}%`;

export const dateTime = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
