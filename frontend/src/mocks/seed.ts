/* Seed screenings for the dashboard and review queue. PLACEHOLDER patients and values.
   Images: public-domain NEI fundus photos from the design kit (see public/images/LICENSES.md). */
import type { Biomarkers, ScreeningRecord } from "@/lib/types";
import { mockAnalyze, type Scenario } from "./model";

const IMG: Record<Scenario, string> = {
  referable: "/samples/sample-npdr.jpg",
  uncertain: "/samples/sample-uncertain.jpg",
  clean: "/samples/sample-clean-retina.jpg",
  mild: "/samples/sample-clean-retina.jpg",
};

const rows: { id: string; ref: string; at: string; sc: Scenario; b: Biomarkers; review?: ScreeningRecord["review"]; t?: Parameters<typeof mockAnalyze>[4] }[] = [
  { id: "scr_001", ref: "P-0412 · 58 M", at: "2026-12-10T11:42:00+05:30", sc: "referable",
    b: { age: 58, sex: "M", diabetes_duration_years: 12, hba1c: 8.4, fasting_glucose: 160, systolic_bp: 145, diastolic_bp: 90, total_cholesterol: 210, triglycerides: 180, creatinine: 1.1, egfr: 72, bmi: 28.5, smoker: false, on_insulin: true } },
  { id: "scr_002", ref: "P-0411 · 63 F", at: "2026-12-10T11:20:00+05:30", sc: "uncertain",
    b: { age: 63, sex: "F", diabetes_duration_years: 15, hba1c: 9.1, systolic_bp: 152, diastolic_bp: 94, egfr: 61, bmi: 27.1, on_insulin: true }, review: { status: "pending" } },
  { id: "scr_003", ref: "P-0410 · 49 F", at: "2026-12-10T11:05:00+05:30", sc: "clean",
    b: { age: 49, sex: "F", diabetes_duration_years: 9, hba1c: 9.6, fasting_glucose: 190, systolic_bp: 150, diastolic_bp: 92, total_cholesterol: 232, triglycerides: 210, egfr: 68, bmi: 31.2, smoker: false, on_insulin: false } },
  { id: "scr_004", ref: "P-0409 · 55 M", at: "2026-12-10T10:51:00+05:30", sc: "mild", b: {} },
  { id: "scr_005", ref: "P-0408 · 61 M", at: "2026-12-10T10:33:00+05:30", sc: "uncertain", t: { confidence: 0.52, probability: 0.38, severity: 1, reason: "high_uncertainty" },
    b: { age: 61, sex: "M", diabetes_duration_years: 7, hba1c: 7.8, systolic_bp: 138, bmi: 25.4, smoker: true }, review: { status: "pending" } },
  { id: "scr_006", ref: "P-0407 · 44 F", at: "2026-12-10T10:12:00+05:30", sc: "clean",
    b: { age: 44, sex: "F", diabetes_duration_years: 3, hba1c: 6.6, systolic_bp: 122, diastolic_bp: 78, bmi: 23.9, smoker: false, on_insulin: false } },
  { id: "scr_007", ref: "P-0406 · 67 M", at: "2026-12-09T16:40:00+05:30", sc: "referable", t: { severity: 4, probability: 0.96, confidence: 0.91 },
    b: { age: 67, sex: "M", diabetes_duration_years: 18, hba1c: 8.9, systolic_bp: 158, diastolic_bp: 96, egfr: 54, creatinine: 1.4, bmi: 26.8, on_insulin: true } },
  { id: "scr_008", ref: "P-0405 · 52 F", at: "2026-12-09T15:02:00+05:30", sc: "uncertain", t: { confidence: 0.47, reason: "out_of_distribution" },
    b: { age: 52, sex: "F", diabetes_duration_years: 10, hba1c: 8.0, systolic_bp: 140 },
    review: { status: "done", specialist_severity: 2, note: "Moderate NPDR on dilated exam. Refer 3 months.", reviewed_at: "2026-12-09T18:10:00+05:30" } },
];

export const seedScreenings: ScreeningRecord[] = rows.map((r) => ({
  id: r.id,
  created_at: r.at,
  patient_ref: r.ref,
  image_url: IMG[r.sc],
  biomarkers: r.b,
  quality: { gradable: true, quality_score: r.sc === "uncertain" ? 0.64 : 0.87, issues: [] },
  result: mockAnalyze(r.id, r.sc, r.b, undefined, r.t),
  review: r.review,
}));
