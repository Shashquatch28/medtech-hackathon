// Mirrors backend/api/schemas.py (blueprint section 5). Change both together.

export type Band = "low" | "moderate" | "high";
export type Mode = "model" | "demo";
export type Language = "en" | "hi" | "mr";

export interface Biomarkers {
  age?: number;
  sex?: "M" | "F";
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

export interface Quality {
  gradable: boolean;
  quality_score: number;
  issues: string[];
}

export interface Factor {
  factor: keyof Biomarkers;
  contribution: number;
  direction: "increases" | "decreases";
}

export interface Lesion {
  type: string;
  confidence: number;
  x: number;
  y: number;
}

export interface AnalyzeResponse {
  screening_id: string;
  mode: Mode;
  dr_grade: { referable: boolean; severity: number; probability: number; threshold: number };
  uncertainty: { confidence: number; defer: boolean; reason: string };
  heatmap: string;
  risk: {
    fused_score: number;
    band: Band;
    image_prob: number;
    biomarker_prob: number | null;
    image_only: boolean;
    biomarker_model: "placeholder" | "trained" | null;
    fusion_fitted: boolean;
  };
  explanations: { lesions: Lesion[]; shap: Factor[] };
}

export interface WhatIfResponse {
  new_fused_score: number;
  delta: number;
  band: Band;
}

export interface ReportResponse {
  patient_summary: string;
  referral_letter: string;
}

export interface ScreeningSummary {
  screening_id: string;
  created_at: string;
  mode: Mode;
  referable: boolean;
  severity: number;
  fused_score: number;
  band: Band;
  defer: boolean;
  confidence: number;
}

export interface ScreeningDetail {
  created_at: string;
  image: string;
  biomarkers: Biomarkers;
  result: AnalyzeResponse;
}

export interface Api {
  qualityCheck(file: File): Promise<Quality>;
  analyze(image: string, biomarkers: Biomarkers): Promise<AnalyzeResponse>;
  whatIf(screeningId: string, modified: Biomarkers): Promise<WhatIfResponse>;
  report(screeningId: string, language: Language): Promise<ReportResponse>;
  screenings(): Promise<ScreeningSummary[]>;
  screening(id: string): Promise<ScreeningDetail>;
}
