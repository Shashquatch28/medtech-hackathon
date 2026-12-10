import type { Band, Biomarkers, QualityIssue, Severity } from "./types";

export const SEVERITY: Record<Severity, { label: string; hi: string; mr: string; tone: "s0" | "s1" | "s2" | "s3" | "s4"; color: string }> = {
  0: { label: "No DR", hi: "कोई रेटिनोपैथी नहीं", mr: "रेटिनोपॅथी नाही", tone: "s0", color: "var(--color-sev-0)" },
  1: { label: "Mild NPDR", hi: "हल्की रेटिनोपैथी", mr: "सौम्य रेटिनोपॅथी", tone: "s1", color: "var(--color-sev-1)" },
  2: { label: "Moderate NPDR", hi: "मध्यम रेटिनोपैथी", mr: "मध्यम रेटिनोपॅथी", tone: "s2", color: "var(--color-sev-2)" },
  3: { label: "Severe NPDR", hi: "गंभीर रेटिनोपैथी", mr: "गंभीर रेटिनोपॅथी", tone: "s3", color: "var(--color-sev-3)" },
  4: { label: "Proliferative DR", hi: "प्रोलिफ़ेरेटिव रेटिनोपैथी", mr: "प्रोलिफरेटिव्ह रेटिनोपॅथी", tone: "s4", color: "var(--color-sev-4)" },
};

/** Referral interval shown in the UI. Placeholder: confirm with the national DR guideline. */
export const REFERRAL: Record<Severity, { en: string; hi: string; mr: string }> = {
  0: { en: "Rescreen in 12 months", hi: "12 महीने बाद फिर जाँच", mr: "12 महिन्यांनी पुन्हा तपासणी" },
  1: { en: "Rescreen in 6-12 months", hi: "6-12 महीने में फिर जाँच", mr: "6-12 महिन्यांत पुन्हा तपासणी" },
  2: { en: "Ophthalmologist within 3 months", hi: "3 महीने के अंदर", mr: "3 महिन्यांच्या आत" },
  3: { en: "Ophthalmologist within 4 weeks", hi: "4 हफ्ते के अंदर", mr: "4 आठवड्यांच्या आत" },
  4: { en: "Ophthalmologist within 1 week", hi: "1 हफ्ते के अंदर", mr: "1 आठवड्याच्या आत" },
};

export const BAND: Record<Band, { label: string; color: string; bg: string; fg: string; text: string }> = {
  low: { label: "Low", color: "var(--color-sev-0)", bg: "var(--color-sev-0-bg)", fg: "var(--color-sev-0-fg)", text: "Routine follow-up" },
  moderate: { label: "Moderate", color: "var(--color-sev-2)", bg: "var(--color-sev-2-bg)", fg: "var(--color-sev-2-fg)", text: "Tighter control + earlier rescreen" },
  high: { label: "High", color: "var(--color-sev-4)", bg: "var(--color-sev-4-bg)", fg: "var(--color-sev-4-fg)", text: "Refer and manage risk factors" },
};

/** Band thresholds on fused_score. Placeholder until the stacker is calibrated. */
export const bandOf = (s: number): Band => (s < 0.33 ? "low" : s < 0.66 ? "moderate" : "high");

export const QUALITY_ISSUE: Record<string, { title: string; fix: string }> = {
  blur: { title: "Image is blurry", fix: "Hold steady, refocus on the vessels near the optic disc, then retake." },
  low_illumination: { title: "Image is too dark", fix: "Increase flash / illumination, check pupil size (dilate if allowed), retake." },
  overexposed: { title: "Image is washed out", fix: "Lower the flash or move slightly back to reduce glare, retake." },
  field_of_view: { title: "Retina not fully in frame", fix: "Centre the eye so the round retina fills the frame, retake." },
};
export const issueText = (i: QualityIssue) => QUALITY_ISSUE[i] ?? { title: String(i).replace(/_/g, " "), fix: "Retake the photo." };

export const DEFER_REASON: Record<string, string> = {
  low_model_confidence: "The model is not confident about this image.",
  high_uncertainty: "Repeated model passes disagree with each other.",
  head_disagreement: "The referral call and the severity grade contradict each other.",
  out_of_distribution: "This image looks unlike the images the model was trained on.",
  ungradable_after_retake: "Image stayed ungradable after retakes.",
};

export const LESION: Record<string, { label: string; plain: string; color: string }> = {
  microaneurysm: { label: "Microaneurysms", plain: "tiny bulges in small blood vessels", color: "var(--color-lesion-ma)" },
  hemorrhage: { label: "Haemorrhages", plain: "small bleeds in the retina", color: "var(--color-lesion-he)" },
  hard_exudate: { label: "Hard exudates", plain: "fat / protein deposits leaking from vessels", color: "var(--color-lesion-ex)" },
  soft_exudate: { label: "Cotton-wool spots", plain: "patches where the retina is short of blood", color: "var(--color-lesion-se)" },
  neovascularization: { label: "New vessel growth", plain: "fragile new vessels, a sign of advanced disease", color: "var(--color-sev-4)" },
};
LESION.attention_region = { label: "Area the model focused on", plain: "lesion type not identified", color: "var(--color-ai)" };
export const lesionMeta = (t: string) => LESION[t] ?? { label: t.replace(/_/g, " "), plain: "", color: "var(--color-ai)" };

export const FACTOR: Record<string, { label: string; unit?: string; bool?: [string, string] }> = {
  hba1c: { label: "HbA1c", unit: "%" },
  diabetes_duration_years: { label: "Years with diabetes", unit: " yrs" },
  systolic_bp: { label: "Systolic BP", unit: " mmHg" },
  diastolic_bp: { label: "Diastolic BP", unit: " mmHg" },
  fasting_glucose: { label: "Fasting glucose", unit: " mg/dL" },
  total_cholesterol: { label: "Cholesterol", unit: " mg/dL" },
  triglycerides: { label: "Triglycerides", unit: " mg/dL" },
  creatinine: { label: "Creatinine", unit: " mg/dL" },
  egfr: { label: "Kidney function (eGFR)", unit: " mL/min" },
  bmi: { label: "Weight (BMI)", unit: " kg/m²" },
  smoker: { label: "Smoking", bool: ["Smoking", "Not smoking"] },
  on_insulin: { label: "On insulin", bool: ["Being on insulin", "Not needing insulin"] },
  age: { label: "Age", unit: " yrs" },
  sex: { label: "Sex" },
};

export function factorValue(f: string, b: Biomarkers): string | null {
  const v = (b as Record<string, unknown>)[f];
  if (v === undefined || v === null) return null;
  const m = FACTOR[f];
  if (typeof v === "boolean") return v ? "yes" : "no";
  return `${v}${m?.unit ?? ""}`;
}

/** Plain-language sentence for one SHAP item, e.g. "HbA1c of 8.4% raises the risk". */
export function shapSentence(f: string, dir: "increases" | "decreases", b: Biomarkers) {
  const m = FACTOR[f];
  const v = (b as Record<string, unknown>)[f];
  const verb = dir === "increases" ? "raises" : "lowers";
  if (m?.bool && typeof v === "boolean") return `${v ? m.bool[0] : m.bool[1]} ${verb} the risk`;
  if (f === "diabetes_duration_years" && v != null) return `${v} years with diabetes ${verb} the risk`;
  const val = factorValue(f, b);
  return `${m?.label ?? f.replace(/_/g, " ")}${val ? ` of ${val}` : ""} ${verb} the risk`;
}

export const pct = (x: number, d = 0) => `${(x * 100).toFixed(d)}%`;
export const asImageSrc = (s: string) => (/^(data:|https?:|\/|blob:)/.test(s) ? s : `data:image/png;base64,${s}`);

export const fmtDateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false });
