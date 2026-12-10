/* Types for the interface contract in documentation/blueprint.md §5.
   Keep these in sync with the FastAPI service; the backend only has to match them. */

export type Sex = "M" | "F";

export interface Biomarkers {
  age?: number;
  sex?: Sex;
  diabetes_duration_years?: number;
  hba1c?: number;
  fasting_glucose?: number;
  systolic_bp?: number;
  diastolic_bp?: number;
  total_cholesterol?: number;
  triglycerides?: number;
  creatinine?: number;
  egfr?: number;
  bmi?: number;
  smoker?: boolean;
  on_insulin?: boolean;
}

export type QualityIssue = "blur" | "low_illumination" | "overexposed" | "field_of_view" | (string & {});
export interface QualityCheckResponse {
  gradable: boolean;
  quality_score: number;
  issues: QualityIssue[];
}

export type Band = "low" | "moderate" | "high";
export type Severity = 0 | 1 | 2 | 3 | 4;

export interface AnalyzeRequest {
  image: string; // base64
  biomarkers: Biomarkers;
}

export interface ShapItem {
  factor: keyof Biomarkers | (string & {});
  contribution: number;
  direction: "increases" | "decreases";
}

export interface AnalyzeResponse {
  screening_id: string;
  /** Sent by the live service. "demo" means no trained model looked at the photo. */
  mode?: "model" | "demo";
  dr_grade: { referable: boolean; severity: Severity; probability: number };
  uncertainty: { confidence: number; defer: boolean; reason: string };
  heatmap: string; // base64 PNG (with or without data: prefix)
  risk: {
    fused_score: number;
    band: Band;
    image_prob: number;
    /** null / missing → biomarkers absent, image-only fallback (feature 3 graceful degradation) */
    biomarker_prob: number | null;
    biomarker_model?: "placeholder" | "trained" | null;
  };
  explanations: {
    lesions: { type: string; confidence: number }[];
    shap: ShapItem[];
  };
}

export interface WhatIfRequest {
  screening_id: string;
  modified: Partial<Pick<Biomarkers, "hba1c" | "systolic_bp" | "diastolic_bp" | "bmi">>;
}
export interface WhatIfResponse {
  new_fused_score: number;
  delta: number;
  band: Band;
}

export type ReportLanguage = "en" | "hi" | "mr";
export interface ReportRequest {
  screening_id: string;
  language: ReportLanguage;
}
export interface ReportResponse {
  patient_summary: string;
  referral_letter: string;
}

/* ---- Frontend-side record (not part of §5): what we keep per screening ---- */
export interface ScreeningRecord {
  id: string;
  created_at: string; // ISO
  patient_ref: string; // local label only, no PII sent to the AI service
  image_url: string; // original image (object URL or static path)
  biomarkers: Biomarkers;
  quality: QualityCheckResponse;
  result: AnalyzeResponse;
  review?: { status: "pending" | "done"; specialist_severity?: Severity; note?: string; reviewed_at?: string };
}
