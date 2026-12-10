import type { QualityCheckResponse, QualityIssue } from "./types";

/** Raw measures behind the quality gate (blueprint §7): Laplacian variance for blur,
 *  mean brightness inside the field of view, and field-of-view coverage. */
export type QualityMeasures = { lapVar: number; bright: number; fov: number };

/** Thresholds are placeholders tuned on the four sample images only. */
export const QUALITY_LIMITS = { blurMin: 12, darkMax: 50, brightMax: 200, fovMin: 0.35 };

export function measureQuality(d: Uint8ClampedArray, w: number, h: number): QualityMeasures {
  const g = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) g[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];

  let fovN = 0, sum = 0;
  for (let i = 0; i < g.length; i++) if (g[i] > 20) { fovN++; sum += g[i]; }
  const fov = fovN / g.length;
  const bright = fovN ? sum / fovN : 0;

  let n = 0, m = 0, m2 = 0;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x;
    if (g[i] <= 20) continue;
    const lap = -4 * g[i] + g[i - 1] + g[i + 1] + g[i - w] + g[i + w];
    n++; const dlt = lap - m; m += dlt / n; m2 += dlt * (lap - m);
  }
  return { lapVar: n > 1 ? m2 / (n - 1) : 0, bright, fov };
}

export function judgeQuality({ lapVar, bright, fov }: QualityMeasures): QualityCheckResponse {
  const L = QUALITY_LIMITS;
  const issues: QualityIssue[] = [];
  if (lapVar < L.blurMin) issues.push("blur");
  if (bright < L.darkMax) issues.push("low_illumination");
  if (bright > L.brightMax) issues.push("overexposed");
  if (fov < L.fovMin) issues.push("field_of_view");
  const score = 0.5 * Math.min(1, lapVar / 60) + 0.3 * Math.max(0, 1 - Math.abs(bright - 120) / 120) + 0.2 * Math.min(1, fov / 0.7);
  return { gradable: issues.length === 0, quality_score: Math.round(score * 100) / 100, issues };
}

/** Browser-side heuristic quality gate used by the MOCK api. */
export async function heuristicQuality(blob: Blob): Promise<QualityCheckResponse> {
  const bmp = await createImageBitmap(blob);
  const w = 256, h = Math.max(1, Math.round((bmp.height * w) / bmp.width));
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(bmp, 0, 0, w, h);
  return judgeQuality(measureQuality(ctx.getImageData(0, 0, w, h).data, w, h));
}
