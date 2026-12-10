"use client";
import { Field, inputClass } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { cn } from "@/lib/utils";
import type { Biomarkers } from "@/lib/types";

export type FormState = Record<keyof Biomarkers, string>;
export const emptyForm: FormState = {
  age: "", sex: "", diabetes_duration_years: "", hba1c: "", fasting_glucose: "", systolic_bp: "", diastolic_bp: "",
  total_cholesterol: "", triglycerides: "", creatinine: "", egfr: "", bmi: "", smoker: "", on_insulin: "",
};
/** §5 example values (PLACEHOLDER) */
export const sampleForm: FormState = {
  age: "58", sex: "M", diabetes_duration_years: "12", hba1c: "8.4", fasting_glucose: "160", systolic_bp: "145", diastolic_bp: "90",
  total_cholesterol: "210", triglycerides: "180", creatinine: "1.1", egfr: "72", bmi: "28.5", smoker: "false", on_insulin: "true",
};

export function toBiomarkers(f: FormState): Biomarkers {
  const b: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(f)) {
    if (v === "") continue;
    if (k === "sex") b[k] = v;
    else if (k === "smoker" || k === "on_insulin") b[k] = v === "true";
    else if (!Number.isNaN(Number(v))) b[k] = Number(v);
  }
  return b as Biomarkers;
}

type FieldDef = { key: keyof Biomarkers; label: string; unit?: string; min?: number; max?: number; step?: number; hint?: string };
const GROUPS: { title: string; fields: FieldDef[] }[] = [
  { title: "Patient", fields: [
    { key: "age", label: "Age", unit: "yrs", min: 1, max: 110 },
    { key: "diabetes_duration_years", label: "Diabetes duration", unit: "yrs", min: 0, max: 80 },
  ] },
  { title: "Blood sugar", fields: [
    { key: "hba1c", label: "HbA1c", unit: "%", min: 3, max: 18, step: 0.1, hint: "Biggest modifiable factor" },
    { key: "fasting_glucose", label: "Fasting glucose", unit: "mg/dL", min: 40, max: 600 },
  ] },
  { title: "Blood pressure", fields: [
    { key: "systolic_bp", label: "Systolic", unit: "mmHg", min: 70, max: 250 },
    { key: "diastolic_bp", label: "Diastolic", unit: "mmHg", min: 40, max: 150 },
  ] },
  { title: "Lipids", fields: [
    { key: "total_cholesterol", label: "Total cholesterol", unit: "mg/dL", min: 50, max: 500 },
    { key: "triglycerides", label: "Triglycerides", unit: "mg/dL", min: 20, max: 2000 },
  ] },
  { title: "Kidney", fields: [
    { key: "creatinine", label: "Creatinine", unit: "mg/dL", min: 0.1, max: 15, step: 0.1 },
    { key: "egfr", label: "eGFR", unit: "mL/min", min: 1, max: 150 },
  ] },
  { title: "Body", fields: [{ key: "bmi", label: "BMI", unit: "kg/m²", min: 10, max: 70, step: 0.1 }] },
];

export function BiomarkerForm({ value, onChange }: { value: FormState; onChange: (v: FormState) => void }) {
  const set = (k: keyof Biomarkers, v: string) => onChange({ ...value, [k]: v });
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-x-5 gap-y-3">
        <Toggle label="Sex" value={value.sex} onChange={(v) => set("sex", v)} options={[["M", "Male"], ["F", "Female"], ["", "Not given"]]} />
        <Toggle label="On insulin" value={value.on_insulin} onChange={(v) => set("on_insulin", v)} options={[["true", "Yes"], ["false", "No"], ["", "Unknown"]]} />
        <Toggle label="Smoker" value={value.smoker} onChange={(v) => set("smoker", v)} options={[["true", "Yes"], ["false", "No"], ["", "Unknown"]]} />
      </div>
      {GROUPS.map((g) => (
        <fieldset key={g.title}>
          <legend className="mb-2 text-overline uppercase text-subtle">{g.title}</legend>
          <div className="grid grid-cols-2 gap-3">
            {g.fields.map((f) => (
              <Field key={f.key} label={f.label} unit={f.unit} hint={f.hint}>
                <input
                  type="number"
                  inputMode="decimal"
                  className={cn(inputClass, value[f.key] !== "" && "border-teal-600/50 bg-teal-50/50")}
                  min={f.min} max={f.max} step={f.step ?? 1} value={value[f.key]} placeholder="Optional"
                  onChange={(e) => set(f.key, e.target.value)}
                />
              </Field>
            ))}
          </div>
        </fieldset>
      ))}
    </div>
  );
}

function Toggle({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <div>
      <div className="mb-1.5 text-label text-muted" aria-hidden>{label}</div>
      <Segmented label={label} size="sm" value={value} onChange={onChange} options={options.map(([v, l]) => ({ value: v, label: l }))} />
    </div>
  );
}
