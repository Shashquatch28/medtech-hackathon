/* "Talk to Dr Raj": shared, pure helpers for the Tavus AI explainer avatar.
   Used by the browser (to show exactly what will be shared) and by the server route
   (which validates the facts and builds the text sent to Tavus).
   Only de-identified result facts leave the device: no name, patient ref, screening ID or image. */
import { REFERRAL, SEVERITY, lesionMeta, shapSentence } from "./clinical";
import type { Band, ScreeningRecord } from "./types";

export type ExplainerLanguage = "en" | "hi" | "mr";

export type ExplainerFacts = {
  outcome: "refer" | "routine" | "deferred";
  grade: number | null; // ICDR 0–4; null when deferred
  gradeLabel: string | null;
  confidence: number; // 0–1
  recommendation: string;
  lesions: string[];
  riskBand: Band;
  riskScore: number; // 0–1
  imageOnly: boolean;
  raising: string[]; // plain-language factor sentences
  lowering: string[];
};

export const EXPLAINER_LANGUAGES: { value: ExplainerLanguage; label: string; aria: string }[] = [
  { value: "en", label: "English", aria: "English" },
  { value: "hi", label: "हिन्दी", aria: "Hindi" },
  { value: "mr", label: "मराठी", aria: "Marathi" },
];

/** Tavus `properties.languages`: the first entry is the opening language. */
export const TAVUS_LANGUAGES: Record<ExplainerLanguage, string[]> = {
  en: ["en-in", "hi"],
  hi: ["hi", "en-in"],
  mr: ["mr", "hi", "en-in"],
};

/** Spoken first; always discloses that Dr Raj is an AI, not a doctor. Translations are drafts. */
export const GREETING: Record<ExplainerLanguage, string> = {
  en: "Namaste, I am Dr Raj, an AI assistant. I am not a real doctor, but I can explain your eye screening result in simple words. Shall we begin?",
  hi: "नमस्ते, मैं डॉ. राज हूँ, एक AI सहायक। मैं असली डॉक्टर नहीं हूँ, लेकिन आपकी आँखों की जाँच का परिणाम आसान शब्दों में समझा सकता हूँ। क्या हम शुरू करें?",
  mr: "नमस्कार, मी डॉ. राज, एक AI सहाय्यक आहे. मी खरा डॉक्टर नाही, पण तुमच्या डोळ्यांच्या तपासणीचा निकाल सोप्या शब्दांत समजावून सांगू शकतो. सुरू करूया का?",
};

const LANG_NAME: Record<ExplainerLanguage, string> = { en: "English (Indian English)", hi: "Hindi", mr: "Marathi" };

export function factsFromRecord(rec: ScreeningRecord): ExplainerFacts {
  const r = rec.result;
  const defer = r.uncertainty.defer;
  const reviewedGrade = rec.review?.status === "done" ? rec.review.specialist_severity : undefined;
  const grade = reviewedGrade ?? (defer ? null : r.dr_grade.severity);
  const outcome: ExplainerFacts["outcome"] = grade === null ? "deferred" : grade >= 2 ? "refer" : "routine";
  const shap = r.explanations.shap;
  return {
    outcome,
    grade,
    gradeLabel: grade === null ? null : SEVERITY[grade as keyof typeof SEVERITY].label,
    confidence: r.uncertainty.confidence,
    recommendation: grade === null
      ? "A specialist will look at the eye photo and the clinic will contact the patient with the result."
      : REFERRAL[grade as keyof typeof REFERRAL].en,
    // The live service marks where the model looked, which is not a sign of disease: leave it out.
    lesions: grade === null ? [] : r.explanations.lesions.filter((l) => l.type !== "attention_region").map((l) => { const m = lesionMeta(l.type); return m.plain ? `${m.label} (${m.plain})` : m.label; }),
    riskBand: r.risk.band,
    riskScore: r.risk.fused_score,
    imageOnly: r.risk.biomarker_prob == null,
    raising: shap.filter((s) => s.direction === "increases").slice(0, 4).map((s) => shapSentence(s.factor, s.direction, rec.biomarkers)),
    lowering: shap.filter((s) => s.direction === "decreases").slice(0, 2).map((s) => shapSentence(s.factor, s.direction, rec.biomarkers)),
  };
}

/** Human-readable list for the consent screen (what Dr Raj will be told). */
export function factLines(f: ExplainerFacts): string[] {
  const out = [
    f.outcome === "deferred"
      ? `The AI was not confident (${Math.round(f.confidence * 100)}%), so a specialist will grade the photo`
      : `ICDR grade ${f.grade} (${f.gradeLabel}), ${f.outcome === "refer" ? "referable" : "not referable"}, AI confidence ${Math.round(f.confidence * 100)}%`,
    `Recommendation: ${f.recommendation}`,
    `Overall risk: ${f.riskBand} (${f.riskScore.toFixed(2)})${f.imageOnly ? ", from the eye photo only" : ""}`,
  ];
  if (f.lesions.length) out.push(`Signs seen: ${f.lesions.join("; ")}`);
  if (f.raising.length) out.push(`Raising the risk: ${f.raising.join("; ")}`);
  if (f.lowering.length) out.push(`Lowering the risk: ${f.lowering.join("; ")}`);
  return out;
}

/** Text appended to Dr Raj's persona prompt for this conversation (Tavus `conversational_context`). */
export function contextText(f: ExplainerFacts, lang: ExplainerLanguage): string {
  const lines = [
    "Screening result to explain to the patient (from the RetinaProof prototype; values may be placeholder demo data):",
    ...factLines(f).map((l) => `- ${l}`),
  ];
  if (f.outcome === "deferred")
    lines.push("Important: the AI deferred this case. Do NOT state or guess any grade. Explain that a specialist double-checks unclear photos for safety, and that this is not bad news by itself.");
  lines.push(
    `Speak ${LANG_NAME[lang]} unless the patient switches language. The patient is at a primary health centre right after the screening.`,
    "Keep each answer to two or three short sentences. Never change the recommendation above.",
  );
  return lines.join("\n");
}

/* ------------------------------------------------------------------ validation (server) */
const BANDS: Band[] = ["low", "moderate", "high"];
const clean = (s: unknown, max = 160) => (typeof s === "string" ? s.replace(/[\r\n\t]+/g, " ").trim().slice(0, max) : null);
const strList = (v: unknown, n: number) => (Array.isArray(v) ? v.slice(0, n).map((x) => clean(x)).filter((x): x is string => !!x) : []);
const unit = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : null);

/** Strict parse of an untrusted request body. Returns null when anything is off. */
export function parseFacts(v: unknown): ExplainerFacts | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const outcome = o.outcome === "refer" || o.outcome === "routine" || o.outcome === "deferred" ? o.outcome : null;
  const grade = o.grade === null ? null : typeof o.grade === "number" && Number.isInteger(o.grade) && o.grade >= 0 && o.grade <= 4 ? o.grade : undefined;
  const confidence = unit(o.confidence);
  const riskScore = unit(o.riskScore);
  const riskBand = BANDS.includes(o.riskBand as Band) ? (o.riskBand as Band) : null;
  const recommendation = clean(o.recommendation, 200);
  if (!outcome || grade === undefined || confidence === null || riskScore === null || !riskBand || !recommendation) return null;
  if ((outcome === "deferred") !== (grade === null)) return null;
  return {
    outcome, grade, confidence, riskBand, riskScore, recommendation,
    gradeLabel: grade === null ? null : clean(o.gradeLabel, 40),
    imageOnly: o.imageOnly === true,
    lesions: strList(o.lesions, 6),
    raising: strList(o.raising, 4),
    lowering: strList(o.lowering, 2),
  };
}

export const isExplainerLanguage = (v: unknown): v is ExplainerLanguage => v === "en" || v === "hi" || v === "mr";
