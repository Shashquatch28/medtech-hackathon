// Sample data for building the UI without the backend. Nothing here is a real result.
import type {
  AnalyzeResponse,
  Api,
  Band,
  Biomarkers,
  ScreeningDetail,
  ScreeningSummary,
} from "../types";
import { ApiError } from "./http";

const wait = () => new Promise((resolve) => setTimeout(resolve, 350));

function canvas(draw: (ctx: CanvasRenderingContext2D) => void, size = 600): string {
  const element = document.createElement("canvas");
  element.width = element.height = size;
  draw(element.getContext("2d")!);
  return element.toDataURL("image/png");
}

function disc(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string | CanvasGradient) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/** A drawn placeholder retina, not a photograph. */
const drawnRetina = () =>
  canvas((ctx) => {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, 600, 600);
    disc(ctx, 300, 300, 285, "#a24e26");
    ctx.strokeStyle = "#69231a";
    for (let i = 0; i < 14; i++) {
      const angle = (i / 14) * Math.PI * 2;
      ctx.lineWidth = i % 2 ? 3 : 6;
      ctx.beginPath();
      ctx.moveTo(430, 300);
      ctx.quadraticCurveTo(
        300 + 170 * Math.cos(angle + 0.7),
        300 + 170 * Math.sin(angle + 0.7),
        300 + 270 * Math.cos(angle),
        300 + 270 * Math.sin(angle),
      );
      ctx.stroke();
    }
    disc(ctx, 430, 300, 34, "#ebc878");
  });

const drawnHeatmap = () =>
  canvas((ctx) => {
    const glow = ctx.createRadialGradient(230, 240, 0, 230, 240, 130);
    glow.addColorStop(0, "rgba(255,20,0,0.9)");
    glow.addColorStop(0.5, "rgba(255,220,0,0.65)");
    glow.addColorStop(1, "rgba(0,120,255,0)");
    disc(ctx, 230, 240, 130, glow);
  }).split(",")[1];

const bandOf = (score: number, referable: boolean): Band =>
  score >= 0.66 ? "high" : score >= 0.33 || referable ? "moderate" : "low";

const round = (n: number) => Math.round(n * 1000) / 1000;

interface Case {
  probability: number;
  severity: number;
  defer?: boolean;
  biomarkers: Biomarkers;
}

function makeResult(id: string, c: Case): AnalyzeResponse {
  const referable = c.probability >= 0.5;
  const hasBiomarkers = Object.keys(c.biomarkers).length > 0;
  const bio = hasBiomarkers ? riskOf(c.biomarkers) : null;
  const fused = bio === null ? c.probability : round(0.7 * c.probability + 0.3 * bio);
  return {
    screening_id: id,
    mode: "demo",
    dr_grade: { referable, severity: c.severity, probability: c.probability, threshold: 0.5 },
    uncertainty: c.defer
      ? { confidence: 0.41, defer: true, reason: "low_model_confidence" }
      : { confidence: 0.88, defer: false, reason: "" },
    heatmap: drawnHeatmap(),
    risk: {
      fused_score: fused,
      band: bandOf(fused, referable),
      image_prob: c.probability,
      biomarker_prob: bio,
      image_only: bio === null,
      biomarker_model: bio === null ? null : "placeholder",
      fusion_fitted: false,
    },
    explanations: {
      lesions: [{ type: "attention_region", confidence: 0.9, x: 0.38, y: 0.4 }],
      shap: !hasBiomarkers
        ? []
        : [
            { factor: "hba1c", contribution: 0.22, direction: "increases" },
            { factor: "diabetes_duration_years", contribution: 0.15, direction: "increases" },
            { factor: "systolic_bp", contribution: 0.06, direction: "increases" },
            { factor: "egfr", contribution: -0.04, direction: "decreases" },
          ],
    },
  };
}

function riskOf(b: Biomarkers): number {
  const z =
    -0.85 +
    0.3 * ((b.hba1c ?? 7) - 7) +
    0.08 * ((b.diabetes_duration_years ?? 10) - 10) +
    0.015 * ((b.systolic_bp ?? 130) - 130) +
    0.01 * ((b.diastolic_bp ?? 80) - 80) +
    0.02 * ((b.bmi ?? 25) - 25);
  return round(1 / (1 + Math.exp(-z)));
}

const STORE_KEY = "mock-screenings";
let records: ScreeningDetail[] | null = null;

function seed(): ScreeningDetail[] {
  const image = drawnRetina();
  const cases: Case[] = [
    { probability: 0.08, severity: 0, biomarkers: { age: 44, sex: "F", hba1c: 6.4 } },
    { probability: 0.55, severity: 2, defer: true, biomarkers: {} },
    {
      probability: 0.91,
      severity: 3,
      biomarkers: { age: 58, sex: "M", diabetes_duration_years: 12, hba1c: 8.4, systolic_bp: 145, diastolic_bp: 90, egfr: 72, bmi: 28.5 },
    },
  ];
  return cases.map((c, i) => ({
    created_at: new Date(Date.now() - (cases.length - i) * 3_600_000).toISOString(),
    image,
    biomarkers: c.biomarkers,
    result: makeResult(`scr_${String(i + 1).padStart(3, "0")}`, c),
  }));
}

function all(): ScreeningDetail[] {
  if (!records) {
    try {
      records = JSON.parse(sessionStorage.getItem(STORE_KEY) ?? "null");
    } catch {
      records = null;
    }
    records ??= seed();
  }
  return records;
}

function find(id: string): ScreeningDetail {
  const record = all().find((r) => r.result.screening_id === id);
  if (!record) throw new ApiError(`No screening ${id}.`, "unknown_screening");
  return record;
}

export const mockApi: Api = {
  // Name a file with "bad" in it to see the recapture flow.
  async qualityCheck(file) {
    await wait();
    return file.name.toLowerCase().includes("bad")
      ? { gradable: false, quality_score: 0.31, issues: ["blur", "low_illumination"] }
      : { gradable: true, quality_score: 0.87, issues: [] };
  },

  async analyze(image, biomarkers) {
    await wait();
    const id = `scr_${String(all().length + 1).padStart(3, "0")}`;
    const result = makeResult(id, { probability: 0.91, severity: 3, biomarkers });
    all().push({ created_at: new Date().toISOString(), image, biomarkers, result });
    try {
      sessionStorage.setItem(STORE_KEY, JSON.stringify(records));
    } catch {
      // Storage full or blocked: the record still lives until reload.
    }
    return result;
  },

  async whatIf(id, modified) {
    await wait();
    const { biomarkers, result } = find(id);
    const delta = 0.3 * (riskOf({ ...biomarkers, ...modified }) - riskOf(biomarkers));
    const score = round(result.risk.fused_score + delta);
    return { new_fused_score: score, delta: round(delta), band: bandOf(score, result.dr_grade.referable) };
  },

  async report(id, language) {
    await wait();
    const { result } = find(id);
    return {
      patient_summary: `[Sample text, language "${language}"] Please see an eye specialist.`,
      referral_letter: `[Sample text, language "${language}"]\nScreening ${result.screening_id}.`,
    };
  },

  async screenings(): Promise<ScreeningSummary[]> {
    await wait();
    return all()
      .map((r) => ({
        screening_id: r.result.screening_id,
        created_at: r.created_at,
        mode: r.result.mode,
        referable: r.result.dr_grade.referable,
        severity: r.result.dr_grade.severity,
        fused_score: r.result.risk.fused_score,
        band: r.result.risk.band,
        defer: r.result.uncertainty.defer,
        confidence: r.result.uncertainty.confidence,
      }))
      .reverse();
  },

  async screening(id) {
    await wait();
    return find(id);
  },
};
