/* Pure derivations over screening records, shared by the shell, dashboard and review queue. */
import type { Band, ScreeningRecord, Severity } from "./types";

export const isDeferred = (s: ScreeningRecord) => s.result.uncertainty.defer;
export const isPendingReview = (s: ScreeningRecord) => isDeferred(s) && s.review?.status !== "done";
export const isReferable = (s: ScreeningRecord) => !isDeferred(s) && s.result.dr_grade.referable;
export const isImageOnly = (s: ScreeningRecord) => s.result.risk.biomarker_prob == null;

/** What should happen next for this screening: the one status a clinician scans for. */
export type Outcome = "awaiting" | "reviewed" | "refer" | "routine";
export function outcomeOf(s: ScreeningRecord): Outcome {
  if (isDeferred(s)) return s.review?.status === "done" ? "reviewed" : "awaiting";
  return s.result.dr_grade.referable ? "refer" : "routine";
}
export const OUTCOME: Record<Outcome, { label: string; color: string; fg: string; bg: string }> = {
  awaiting: { label: "Awaiting specialist", color: "var(--color-defer)", fg: "var(--color-defer-fg)", bg: "var(--color-defer-bg)" },
  reviewed: { label: "Specialist graded", color: "var(--color-teal-600)", fg: "var(--color-teal-800)", bg: "var(--color-teal-50)" },
  refer: { label: "Refer", color: "var(--color-sev-4)", fg: "var(--color-sev-4-fg)", bg: "var(--color-sev-4-bg)" },
  routine: { label: "Routine rescreen", color: "var(--color-sev-0)", fg: "var(--color-sev-0-fg)", bg: "var(--color-sev-0-bg)" },
};

/** The grade a clinician should act on: specialist grade if reviewed, else the AI grade (null when deferred and unreviewed). */
export function effectiveSeverity(s: ScreeningRecord): Severity | null {
  if (s.review?.status === "done" && s.review.specialist_severity !== undefined) return s.review.specialist_severity;
  return isDeferred(s) ? null : s.result.dr_grade.severity;
}

export function statsOf(all: ScreeningRecord[]) {
  const bySeverity: Record<Severity, number> = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0 };
  const byBand: Record<Band, number> = { low: 0, moderate: 0, high: 0 };
  let pending = 0, referable = 0, imageOnly = 0, confSum = 0;
  for (const s of all) {
    const sev = effectiveSeverity(s);
    if (sev !== null) bySeverity[sev]++;
    byBand[s.result.risk.band]++;
    if (isPendingReview(s)) pending++;
    if (isReferable(s)) referable++;
    if (isImageOnly(s)) imageOnly++;
    confSum += s.result.uncertainty.confidence;
  }
  const deferred = all.filter(isDeferred).length;
  return {
    total: all.length,
    pending,
    referable,
    imageOnly,
    high: byBand.high,
    deferred,
    deferRate: all.length ? deferred / all.length : 0,
    meanConfidence: all.length ? confSum / all.length : 0,
    bySeverity,
    byBand,
  };
}
export type Stats = ReturnType<typeof statsOf>;
